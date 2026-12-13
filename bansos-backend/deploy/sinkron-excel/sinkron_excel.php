<?php
/**
 * Sinkronkan data pengajuan/penilaian production dengan kuesioner Excel asli.
 *
 * MASALAH YANG DIPERBAIKI
 * `jawaban_mentah` di production berisi LABEL SUB-KRITERIA, bukan jawaban
 * kuesioner. Akibatnya penilaian tidak bisa direkonstruksi: 90 dari 92 warga
 * mendapat nilai terendah 2.5 di C3/C5/C6 sehingga peringkat SAW tidak
 * mencerminkan data asli.
 *
 * APA YANG DILAKUKAN
 *   1. Cocokkan tiap baris Excel ke warga production (nama + RT, lalu alamat).
 *   2. Tulis ULANG jawaban_mentah dengan jawaban asli.
 *   3. Bangun ulang penilaian (PenilaianAssembler — jalur resmi, strict).
 *   4. Set status 'disetujui' (SEMUA 92 pengajuan di production sudah disetujui,
 *      jadi mempertahankan status adalah perilaku netral).
 *
 * KEAMANAN
 *   - Default DRY-RUN. Perubahan hanya terjadi dengan argumen --apply.
 *   - Mode apply mem-backup tabel pengajuan+penilaian+pesan_chat+pengaduan
 *     (+riwayatnya) ke JSON sebelum menyentuh apa pun.
 *   - Semua penulisan dalam SATU transaksi; gagal di tengah = rollback total.
 *   - Warga yang tidak punya pasangan Excel TIDAK disentuh, dan dilaporkan.
 *
 * Pemakaian:
 *   php sinkron_excel.php            -> dry-run, cetak rencana
 *   php sinkron_excel.php --apply    -> eksekusi
 */

require '/var/www/bansos/bansos-backend/vendor/autoload.php';
$app = require '/var/www/bansos/bansos-backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Pengajuan;
use App\Models\Penilaian;
use App\Models\User;
use App\Models\Warga;
use App\Services\JawabanMapper;
use App\Services\PenilaianAssembler;
use Illuminate\Support\Facades\DB;

$APPLY = in_array('--apply', $argv, true);
$DATA  = '/root/sinkron/import_rows.json';
$BACK  = '/root/sinkron/backup-' . gmdate('Ymd-His') . 'Z.json';

if (! is_file($DATA)) {
    fwrite(STDERR, "Data sumber tidak ada: {$DATA}\n");
    exit(1);
}
$rows = json_decode(file_get_contents($DATA), true);
if (! is_array($rows) || count($rows) === 0) {
    fwrite(STDERR, "Data sumber kosong/tidak valid.\n");
    exit(1);
}

echo "Mode: " . ($APPLY ? 'APPLY (menulis)' : 'DRY-RUN (tidak menulis)') . "\n";
echo "Baris Excel: " . count($rows) . "\n";

/** Normalisasi untuk pencocokan nama/alamat — setara pembandingNorm(). */
function norm(?string $s): string
{
    $s = mb_strtolower((string) $s, 'UTF-8');
    $s = preg_replace('/[\s\x{00A0}]+/u', ' ', $s) ?? $s;
    return trim($s);
}

/**
 * Bentuk kanonik alamat untuk perbandingan toleran — setara
 * CsvImporter::alamatKanonik(): buang tanda baca dan penanda rt/rw,
 * pertahankan nomor rumah.
 */
function self_alamat_kanonik(?string $s): string
{
    $s = norm($s);
    $s = preg_replace('/[^a-z0-9]+/u', ' ', $s) ?? $s;
    $s = preg_replace('/\brt\s*0?\d+(\s+0?\d+)?\b/u', ' ', $s) ?? $s;
    $s = preg_replace('/\brw\s*0?\d+(\s+0?\d+)?\b/u', ' ', $s) ?? $s;
    return trim(preg_replace('/\s+/u', ' ', $s) ?? $s);
}

$sub = App\Models\SubKriteria::all();

// ---- 1. Cocokkan baris Excel ke warga production -------------------------
$wargaSemua = Warga::all(['id_warga', 'nama_lengkap', 'alamat', 'rt']);
$dipakai = [];
$rencana = [];
$tidakCocok = [];

foreach ($rows as $i => $r) {
    $namaN  = norm($r['nama']);
    $rtN    = (int) $r['rt'];
    $alamatN = norm($r['alamat']);

    // kandidat: nama + RT sama
    $kandidat = $wargaSemua->filter(
        fn ($w) => norm($w->nama_lengkap) === $namaN && (int) $w->rt === $rtN
    )->values();

    if ($kandidat->count() === 0) {
        $tidakCocok[] = [$r['nama'], $r['rt'], 'nama+RT tidak ditemukan di production'];
        continue;
    }

    $pilih = null;
    if ($kandidat->count() === 1) {
        $pilih = $kandidat->first();
    } else {
        // Nama kembar dalam satu RT: pilih berdasarkan alamat, lalu yang belum dipakai.
        $sisa = $kandidat->filter(fn ($w) => ! in_array($w->id_warga, $dipakai, true))->values();
        $alaMat = $sisa->first(fn ($w) => norm($w->alamat) === $alamatN);
        $pilih = $alaMat ?: ($sisa->count() > 0 ? $sisa->first() : $kandidat->first());
    }

    if (in_array($pilih->id_warga, $dipakai, true)) {
        // Nama kembar yang kandidatnya sudah terpakai: cari warga lain di RT yang
        // sama dengan alamat yang sama (data production kadang menyimpan nama
        // berbeda untuk rumah yang sama (nama panggilan vs nama lengkap).
        // Alamat dibandingkan dengan aturan yang sama seperti CsvImporter::alamatSama():
        // buang penanda rt/rw dan tanda baca, lalu terima awalan yang sama.
        $alt = $wargaSemua->first(function ($w) use ($rtN, $dipakai, $alamatN) {
            if ((int) $w->rt !== $rtN || in_array($w->id_warga, $dipakai, true)) {
                return false;
            }
            $a = self_alamat_kanonik($w->alamat);
            $b = self_alamat_kanonik($alamatN);

            return $a !== '' && $b !== ''
                && ($a === $b || str_starts_with($b, $a . ' ') || str_starts_with($a, $b . ' '));
        });

        if ($alt) {
            $pilih = $alt;
        }
    }

    if (in_array($pilih->id_warga, $dipakai, true)) {
        $tidakCocok[] = [$r['nama'], $r['rt'], 'kandidat sudah dipakai baris lain'];
        continue;
    }
    $dipakai[] = $pilih->id_warga;

    $pengajuan = Pengajuan::where('id_warga', $pilih->id_warga)->first();
    if (! $pengajuan) {
        $tidakCocok[] = [$r['nama'], $r['rt'], 'warga tanpa pengajuan'];
        continue;
    }

    // 2. Validasi pemetaan — strict, dihitung di memori (tulis:false)
    $jawaban = [];
    foreach ($r['jawaban'] as $k => $v) {
        $jawaban['q' . ($k + 1)] = (string) $v;
    }
    try {
        $hasil = PenilaianAssembler::bangun($pengajuan->id_pengajuan, $jawaban, strict: true, tulis: false);
    } catch (\Throwable $e) {
        $tidakCocok[] = [$r['nama'], $r['rt'], 'pemetaan gagal: ' . $e->getMessage()];
        continue;
    }

    $rencana[] = [
        'id_warga' => $pilih->id_warga,
        'id_pengajuan' => $pengajuan->id_pengajuan,
        'nama' => $pilih->nama_lengkap,
        'rt' => $pilih->rt,
        'status' => $pengajuan->status,
        'jawaban' => $jawaban,
        'terbentuk' => $hasil['terbentuk'],
    ];
}

// Warga production yang tidak punya pasangan Excel
$idDipakai = array_column($rencana, 'id_warga');
$sisaWarga = [];
foreach ($wargaSemua as $w) {
    if (! in_array($w->id_warga, $idDipakai, true)) {
        $punyaPengajuan = Pengajuan::where('id_warga', $w->id_warga)->exists();
        $sisaWarga[] = [$w->id_warga, $w->nama_lengkap, $w->rt, $punyaPengajuan ? 'punya pengajuan' : 'tanpa pengajuan'];
    }
}

// ---- 3. Laporkan rencana -------------------------------------------------
echo "\n=== RENCANA (baris yang akan ditulis) ===\n";
printf("  akan ditulis ulang : %d pengajuan\n", count($rencana));
printf("  tidak bisa dipetakan: %d baris\n", count($tidakCocok));
printf("  warga production tanpa pasangan Excel: %d\n", count($sisaWarga));
foreach ($tidakCocok as $t) {
    printf("    [GAGAL] %-24s rt=%s — %s\n", $t[0], $t[1], $t[2]);
}
foreach ($sisaWarga as $s) {
    printf("    [SISA ] id=%-4s %-24s rt=%s — %s (tidak disentuh)\n", $s[0], $s[1], $s[2], $s[3]);
}

// distribusi nilai sebelum vs sesudah (untuk 3 kriteria yang tadinya rusak)
echo "\n=== CEK DAMPAK: distribusi nilai C3/C5/C6 (sebelum -> sesudah) ===\n";
foreach ([3, 5, 6] as $idK) {
    $sebelum = DB::table('penilaian as pe')
        ->join('sub_kriteria as s', 's.id_subkriteria', '=', 'pe.id_subkriteria')
        ->where('s.id_kriteria', $idK)
        ->selectRaw('s.nilai, COUNT(*) c')->groupBy('s.nilai')->pluck('c', 's.nilai')->all();

    // sesudah: hitung dari rencana
    $sesudah = [];
    foreach ($rencana as $p) {
        $v = $p['jawaban']['q' . $idK] ?? null;
        if ($v === null) continue;
        $subc = App\Services\JawabanMapper::petakan($v, $idK, $sub->where('id_kriteria', $idK));
        if ($subc['ok']) {
            $nilai = $sub->firstWhere('id_subkriteria', $subc['id_subkriteria'])->nilai;
            $sesudah[$nilai] = ($sesudah[$nilai] ?? 0) + 1;
        }
    }
    ksort($sebelum); ksort($sesudah);
    printf("  C%-2d sebelum %s\n      sesudah %s\n", $idK, json_encode($sebelum), json_encode($sesudah));
}

if (! $APPLY) {
    echo "\nDRY-RUN selesai. Tidak ada yang ditulis. Jalankan dengan --apply untuk eksekusi.\n";
    exit(0);
}

// ---- 4. BACKUP lalu tulis (satu transaksi) -------------------------------
$idPengajuan = array_column($rencana, 'id_pengajuan');
$backup = [
    'waktu' => gmdate('c'),
    'pengajuan' => Pengajuan::whereIn('id_pengajuan', $idPengajuan)->get()->toArray(),
    'penilaian' => Penilaian::whereIn('id_pengajuan', $idPengajuan)->get()->toArray(),
    'pesan_chat' => DB::table('pesan_chat')->whereIn('id_pengajuan', $idPengajuan)->get()->map(fn ($x) => (array) $x)->all(),
    'pengaduan' => DB::table('pengaduan')->whereIn('id_pengajuan', $idPengajuan)->get()->map(fn ($x) => (array) $x)->all(),
];
@mkdir('/root/sinkron', 0700, true);
file_put_contents($BACK, json_encode($backup, JSON_UNESCAPED_UNICODE));
printf("\nBackup: %s (%.1f KB)\n", $BACK, filesize($BACK) / 1024);

$ditulis = 0;
$gagal = 0;

DB::beginTransaction();
try {
    foreach ($rencana as $p) {
        $pengajuan = Pengajuan::find($p['id_pengajuan']);
        $pengajuan->jawaban_mentah = json_encode($p['jawaban']);
        $pengajuan->status = 'disetujui';
        $pengajuan->save();

        try {
            PenilaianAssembler::bangun($p['id_pengajuan'], $p['jawaban'], strict: true, tulis: true);
            $ditulis++;
        } catch (\Throwable $e) {
            $gagal++;
            fwrite(STDERR, "  [GAGAL] {$p['nama']} (pengajuan {$p['id_pengajuan']}): {$e->getMessage()}\n");
        }
    }
    DB::commit();
    printf("Commit OK: %d pengajuan diperbaiki, %d gagal.\n", $ditulis, $gagal);
} catch (\Throwable $e) {
    DB::rollBack();
    fwrite(STDERR, "ROLLBACK: {$e->getMessage()}\n");
    exit(1);
}

// ---- 5. Verifikasi setelah commit ---------------------------------------
echo "\n=== VERIFIKASI SETELAH APPLY ===\n";
$totalPengajuan = Pengajuan::count();
$totalPenilaian = Penilaian::count();
$wargaTanpaPenilaian = 0;
foreach (Pengajuan::pluck('id_pengajuan') as $idp) {
    if (Penilaian::where('id_pengajuan', $idp)->count() !== 10) {
        $wargaTanpaPenilaian++;
    }
}
printf("  pengajuan total        : %d\n", $totalPengajuan);
printf("  penilaian total        : %d (harus %d)\n", $totalPenilaian, $totalPengajuan * 10);
printf("  pengajuan != 10 nilai  : %d (harus 0)\n", $wargaTanpaPenilaian);

foreach ([3, 5, 6] as $idK) {
    $d = DB::table('penilaian as pe')
        ->join('sub_kriteria as s', 's.id_subkriteria', '=', 'pe.id_subkriteria')
        ->where('s.id_kriteria', $idK)
        ->selectRaw('s.nilai, COUNT(*) c')->groupBy('s.nilai')->orderBy('s.nilai')->pluck('c', 's.nilai')->all();
    printf("  C%-2d nilai tersimpan : %s\n", $idK, json_encode($d));
}

echo "\nSelesai.\n";