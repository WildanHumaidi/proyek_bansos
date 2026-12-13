<?php
/**
 * Samakan nama tampilan warga dengan ejaan di file Excel.
 *
 * KAPAN DIPAKAI
 * Setelah sinkron data, kadang satu baris Excel tersimpan di production dengan
 * ejaan nama berbeda (nama panggilan vs nama lengkap, atau salah ketik saat
 * impor lama). Kalau SELURUH 10 jawaban baris itu identik dengan satu baris
 * Excel dan skornya sama, itu rumah yang SAMA — jangan dihapus. Cukup samakan
 * nama tampilannya dengan script ini.
 *
 * Kredensial login TIDAK diubah: kolom `username` sengaja dibiarkan supaya
 * warga tetap bisa masuk dengan akun yang sudah dibagikan.
 *
 * Pemakaian:
 *   php samakan_nama_warga.php --id=12 --nama-baru="Nama Lengkap" [--apply]
 *
 * Tanpa --apply = dry-run (default). Assertion nama lama opsional lewat
 * --nama-lama="..." untuk mencegah salah id.
 */

require '/var/www/bansos/bansos-backend/vendor/autoload.php';
$app = require '/var/www/bansos/bansos-backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;

$APPLY = in_array('--apply', $argv, true);
$ID = null;
$NAMA_BARU = null;
$NAMA_LAMA = null;

foreach ($argv as $a) {
    if (str_starts_with($a, '--id=')) {
        $ID = (int) substr($a, 5);
    } elseif (str_starts_with($a, '--nama-baru=')) {
        $NAMA_BARU = substr($a, strlen('--nama-baru='));
    } elseif (str_starts_with($a, '--nama-lama=')) {
        $NAMA_LAMA = substr($a, strlen('--nama-lama='));
    }
}

if (! $ID || ! $NAMA_BARU) {
    fwrite(STDERR, "Wajib: --id=<id_warga> --nama-baru=\"<nama>\" [--nama-lama=\"<nama>\"] [--apply]\n");
    exit(1);
}

$w = DB::table('warga')->where('id_warga', $ID)->first();
if (! $w) {
    fwrite(STDERR, "BATAL: warga id={$ID} tidak ada.\n");
    exit(1);
}

// Assertion: kalau --nama-lama diberikan, harus cocok (anti id-bergeser).
if ($NAMA_LAMA !== null && mb_strtolower(trim($w->nama_lengkap)) !== mb_strtolower(trim($NAMA_LAMA))) {
    fwrite(STDERR, "BATAL: id={$ID} bernama '{$w->nama_lengkap}', diharapkan '{$NAMA_LAMA}'.\n");
    exit(1);
}

echo "Mode: " . ($APPLY ? 'APPLY' : 'DRY-RUN') . "\n";
printf("  warga id=%d: '%s' -> '%s'\n", $ID, $w->nama_lengkap, $NAMA_BARU);

$u = DB::table('users')->where('id_warga', $ID)->first();
if ($u) {
    printf("  users id=%d: '%s' -> '%s' (username '%s' TIDAK diubah)\n", $u->id, $u->name, $NAMA_BARU, $u->username);
}

if (! $APPLY) {
    echo "\nDRY-RUN selesai. Tambahkan --apply untuk menulis.\n";
    exit(0);
}

DB::beginTransaction();
try {
    DB::table('warga')->where('id_warga', $ID)->update(['nama_lengkap' => $NAMA_BARU, 'updated_at' => now()]);
    if ($u) {
        DB::table('users')->where('id_warga', $ID)->update(['name' => $NAMA_BARU, 'updated_at' => now()]);
    }
    DB::commit();
    echo "Commit OK.\n";
} catch (\Throwable $e) {
    DB::rollBack();
    fwrite(STDERR, "ROLLBACK: {$e->getMessage()}\n");
    exit(1);
}

$cek = DB::table('warga')->where('id_warga', $ID)->first();
$cekU = DB::table('users')->where('id_warga', $ID)->first();
printf("\nverifikasi: warga='%s' users.name='%s' username='%s'\n",
    $cek->nama_lengkap, $cekU->name ?? '-', $cekU->username ?? '-');
echo ($cek->nama_lengkap === $NAMA_BARU) ? "LOLOS\n" : "GAGAL\n";
