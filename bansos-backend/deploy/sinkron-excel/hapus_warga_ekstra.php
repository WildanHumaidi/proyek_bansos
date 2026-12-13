<?php
/**
 * Hapus warga yang TIDAK ada di kuesioner Excel RW08, supaya isi DB production
 * persis sama dengan file SPK_SAW_RW08_Meruyung.xlsx (90 responden).
 *
 * Target (dipilih berdasarkan pembandingan, bukan pola teks):
 * Contoh nyata: satu baris data demo manual dan satu akun pengembang, keduanya
 * tidak ada di file Excel sehingga membuat jumlah warga production 92 bukan 90.
 *
 * CATATAN: warga yang namanya berbeda penulisan dari Excel TIDAK otomatis
 * dihapus. Kalau seluruh jawabannya identik dengan satu baris Excel, itu rumah
 * yang sama dan seharusnya di-rename (lihat samakan_nama_warga.php), bukan
 * dihapus — menghapusnya berarti kehilangan satu rumah tangga nyata.
 *
 * KEAMANAN
 *   - Default DRY-RUN; menulis hanya dengan --apply.
 *   - Assertion set-id: berhenti kalau daftar target di DB berbeda dari yang
 *     sudah diperiksa (mencegah id bergeser menghapus orang lain).
 *   - Assertion nama: berhenti kalau nama pada id itu bukan nama yang direview.
 *   - Backup JSON seluruh baris terkait sebelum DELETE.
 *   - Semua DELETE dalam satu transaksi; urutan anak -> induk.
 *   - Verifikasi pasca-commit: hitung ulang semua tabel + cek yatim.
 */

require '/var/www/bansos/bansos-backend/vendor/autoload.php';
$app = require '/var/www/bansos/bansos-backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;

$APPLY = in_array('--apply', $argv, true);

// Target dibaca dari file JSON: [{"id": 1, "nama": "..."}, ...]
// Daftar TIDAK ditanam di script karena repo ini publik — nama warga asli tidak
// boleh masuk riwayat git. Ambil id+nama dari hasil pembandingan DB vs Excel:
//   php sinkron_excel.php --apply --tulis-sisa=/root/sinkron/sisa.json
$FILE_TARGET = '/root/sinkron/hapus-target.json';
foreach ($argv as $a) {
    if (str_starts_with($a, '--target=')) {
        $FILE_TARGET = substr($a, strlen('--target='));
    }
}

if (! is_file($FILE_TARGET)) {
    fwrite(STDERR, "File target tidak ada: {$FILE_TARGET}\n"
        . "Isi dengan JSON: [{\"id\":1,\"nama\":\"Nama Warga\"}, ...]\n");
    exit(1);
}
$daftar = json_decode(file_get_contents($FILE_TARGET), true);
if (! is_array($daftar) || $daftar === []) {
    fwrite(STDERR, "File target kosong/tidak valid.\n");
    exit(1);
}

// Target: id => nama yang wajib cocok (assertion anti id-bergeser).
$TARGET = [];
foreach ($daftar as $d) {
    $TARGET[(int) $d['id']] = (string) $d['nama'];
}
$BACK = '/root/sinkron/hapus-warga-' . gmdate('Ymd-His') . 'Z.json';

echo "Mode: " . ($APPLY ? 'APPLY (menghapus)' : 'DRY-RUN (tidak mengubah)') . "\n";

// ---- 1. ASSERTION: id-set dan nama harus persis seperti yang direview -----
$warga = DB::table('warga')->whereIn('id_warga', array_keys($TARGET))->get()->keyBy('id_warga');

if ($warga->count() !== count($TARGET)) {
    fwrite(STDERR, "BATAL: jumlah warga target tidak sesuai. Ditemukan {$warga->count()}, diharapkan " . count($TARGET) . ".\n");
    exit(1);
}

foreach ($TARGET as $id => $namaHarus) {
    $w = $warga->get($id);
    if (! $w) {
        fwrite(STDERR, "BATAL: id={$id} tidak ada di DB.\n");
        exit(1);
    }
    if (mb_strtolower(trim($w->nama_lengkap)) !== mb_strtolower($namaHarus)) {
        fwrite(STDERR, "BATAL: id={$id} bernama '{$w->nama_lengkap}', diharapkan '{$namaHarus}'. "
            . "Id bergeser — tidak ada yang dihapus.\n");
        exit(1);
    }
}
echo "Assertion OK: " . count($TARGET) . " warga target cocok id + nama.\n";

// ---- 2. Kumpulkan seluruh baris terkait ----------------------------------
$idWarga = array_keys($TARGET);
$pengajuan = DB::table('pengajuan')->whereIn('id_warga', $idWarga)->get();
$idPengajuan = $pengajuan->pluck('id_pengajuan')->all();
$idPengaduan = DB::table('pengaduan')->whereIn('id_pengajuan', $idPengajuan)
    ->orWhereIn('id_warga', $idWarga)->pluck('id_pengaduan')->all();

$isi = [
    'warga' => $warga->values()->map(fn ($x) => (array) $x)->all(),
    'pengajuan' => $pengajuan->map(fn ($x) => (array) $x)->all(),
    'penilaian' => DB::table('penilaian')->whereIn('id_pengajuan', $idPengajuan)->get()->map(fn ($x) => (array) $x)->all(),
    'pesan_chat' => DB::table('pesan_chat')->whereIn('id_pengajuan', $idPengajuan)->get()->map(fn ($x) => (array) $x)->all(),
    'pengaduan' => DB::table('pengaduan')->whereIn('id_pengaduan', $idPengaduan)->get()->map(fn ($x) => (array) $x)->all(),
    'pengaduan_riwayat' => DB::table('pengaduan_riwayat')->whereIn('id_pengaduan', $idPengaduan)->get()->map(fn ($x) => (array) $x)->all(),
    'pengajuan_riwayat' => DB::table('pengajuan_riwayat')->whereIn('id_pengajuan', $idPengajuan)->get()->map(fn ($x) => (array) $x)->all(),
    'users' => DB::table('users')->whereIn('id_warga', $idWarga)->get()->map(fn ($x) => (array) $x)->all(),
];

echo "\n=== YANG AKAN DIHAPUS ===\n";
foreach ($isi as $tabel => $rows) {
    printf("  %-20s %d baris\n", $tabel, count($rows));
}
foreach ($warga as $w) {
    printf("    - id=%-4s %-20s rt=%s\n", $w->id_warga, $w->nama_lengkap, $w->rt);
}
foreach ($isi['users'] as $u) {
    printf("    - akun login: %-12s (%s)\n", $u['username'], $u['role']);
}

// Warga yang SENGAJA tidak dihapus: seluruh id di luar daftar target.
$jumlahTersisa = DB::table('warga')->count() - count($TARGET);
printf("\n  Warga di luar target (tidak disentuh): %d\n", $jumlahTersisa);

if (! $APPLY) {
    echo "\nDRY-RUN selesai. Tidak ada yang dihapus. Jalankan dengan --apply.\n";
    exit(0);
}

// ---- 3. Backup lalu hapus (satu transaksi, anak -> induk) ----------------
@mkdir('/root/sinkron', 0700, true);
file_put_contents($BACK, json_encode(['waktu' => gmdate('c'), 'isi' => $isi], JSON_UNESCAPED_UNICODE));
printf("\nBackup: %s (%.1f KB)\n", $BACK, filesize($BACK) / 1024);

DB::beginTransaction();
try {
    // anak paling dalam dulu
    if ($idPengaduan) {
        DB::table('pengaduan_riwayat')->whereIn('id_pengaduan', $idPengaduan)->delete();
    }
    DB::table('pengaduan')->whereIn('id_pengaduan', $idPengaduan)->delete();
    DB::table('pesan_chat')->whereIn('id_pengajuan', $idPengajuan)->delete();
    DB::table('penilaian')->whereIn('id_pengajuan', $idPengajuan)->delete();
    DB::table('pengajuan_riwayat')->whereIn('id_pengajuan', $idPengajuan)->delete();
    DB::table('pengajuan')->whereIn('id_pengajuan', $idPengajuan)->delete();
    DB::table('users')->whereIn('id_warga', $idWarga)->delete();
    DB::table('warga')->whereIn('id_warga', $idWarga)->delete();

    DB::commit();
    echo "Commit OK.\n";
} catch (\Throwable $e) {
    DB::rollBack();
    fwrite(STDERR, "ROLLBACK: {$e->getMessage()}\n");
    exit(1);
}

// ---- 4. Verifikasi pasca-commit -----------------------------------------
echo "\n=== VERIFIKASI ===\n";
$harap = ['warga' => 90, 'pengajuan' => 90, 'penilaian' => 900];
$gagalCek = 0;
foreach (['warga', 'pengajuan', 'penilaian', 'users', 'pesan_chat', 'pengaduan', 'pengaduan_riwayat', 'pengajuan_riwayat'] as $t) {
    $n = DB::table($t)->count();
    $tanda = '';
    if (isset($harap[$t])) {
        $ok = $n === $harap[$t];
        $tanda = $ok ? '  OK' : '  <-- HARUSNYA ' . $harap[$t];
        if (! $ok) {
            $gagalCek++;
        }
    }
    printf("  %-20s %d%s\n", $t, $n, $tanda);
}

// yatim: pengajuan tanpa warga, penilaian tanpa pengajuan, penilaian != 10
$yatimPengajuan = DB::table('pengajuan as p')->leftJoin('warga as w', 'w.id_warga', '=', 'p.id_warga')->whereNull('w.id_warga')->count();
$yatimPenilaian = DB::table('penilaian as pe')->leftJoin('pengajuan as p', 'p.id_pengajuan', '=', 'pe.id_pengajuan')->whereNull('p.id_pengajuan')->count();

$tidakLengkap = 0;
foreach (DB::table('pengajuan')->pluck('id_pengajuan') as $idp) {
    if (DB::table('penilaian')->where('id_pengajuan', $idp)->count() !== 10) {
        $tidakLengkap++;
    }
}
printf("  pengajuan yatim        %d (harus 0)\n", $yatimPengajuan);
printf("  penilaian yatim        %d (harus 0)\n", $yatimPenilaian);
printf("  pengajuan != 10 nilai  %d (harus 0)\n", $tidakLengkap);
if ($yatimPengajuan || $yatimPenilaian || $tidakLengkap) {
    $gagalCek++;
}

// pastikan target benar-benar hilang
$masihAda = DB::table('warga')->whereIn('id_warga', array_keys($TARGET))->count();
printf("  target masih ada       %d (harus 0)\n", $masihAda);
if ($masihAda) {
    $gagalCek++;
}

echo $gagalCek === 0 ? "\nSEMUA PEMERIKSAAN LOLOS.\n" : "\nADA {$gagalCek} PEMERIKSAAN GAGAL.\n";
exit($gagalCek === 0 ? 0 : 1);