<?php

namespace App\Services;

use App\Models\Pengajuan;
use App\Models\Warga;
use Illuminate\Support\Facades\DB;

/**
 * Import CSV/XLSX warga + kuesioner — jalur tunggal (SSOT).
 *
 * Dipakai oleh endpoint `POST /api/admin/pengajuan/import` (CSV maupun XLSX)
 * DAN seeder `ImportWargaSeeder`. Parsing CSV ada di sini; XLSX diubah menjadi
 * baris dengan bentuk yang sama (lihat XlsxImporter) lalu keduanya diproses
 * oleh `prosesBarisData()` — satu jalur, satu kebijakan baris.
 *
 * Kebijakan baris:
 *  - nama kosong      → ditolak, dicatat nomor barisnya (BUG-11).
 *  - RT tidak valid   → ditolak, bukan di-coerce ke RT 001 (BUG-18).
 *  - duplikat identik (nama + RT + alamat yang sama setelah normalisasi)
 *                     → di-skip dan dilaporkan; TIDAK pernah menimpa data
 *                       existing (BUG-03). Nama kembar dengan RT/alamat
 *                       berbeda dianggap rumah tangga berbeda (BUG-12): kedua
 *                       record dibuat, identitas tidak digabung sembarangan.
 *  - jawaban tak dikenal → error terstruktur berisi nomor baris, kode
 *                       kriteria, jawaban asli, dan alasan (P0-01).
 *  - status hasil impor → 'menunggu' SELALU. Approval hanya lewat aktor
 *                       berwenang (P0-04).
 *
 * Import berjalan dalam satu transaksi: satu baris gagal → seluruh impor
 * di-rollback dan response memuat laporan per baris (atomic import P0-01).
 *
 * Akun warga: bila `$buatAkun` true (dipakai endpoint import), setiap warga
 * yang dibuat — juga warga lama hasil impor sebelumnya yang belum punya akun —
 * langsung mendapat akun login (role warga, tertaut lewat id_warga) dengan
 * aturan App\Services\AkunWarga: username = nama depan (unik, disufiks satu huruf
 * bila bentrok), password awal = nama depan + "123". Password HANYA
 * dikembalikan sekali di laporan impor untuk diteruskan ke warga.
 */
class CsvImporter
{
    private array $laporan = [];

    private bool $buatAkun = false;

    /**
     * Import isi CSV (string mentah).
     *
     * @param  bool  $buatAkun  true = buatkan akun login untuk tiap warga
     * @return array{banyak_import:int, banyak_gagal:int, banyak_skip:int,
     *               banyak_akun:int, baris:array<int,array>, error_header:?string}
     */
    public function impor(string $isiCsv, bool $buatAkun = false): array
    {
        if (trim($isiCsv) === '') {
            return $this->hasilKosong('File CSV kosong.');
        }

        try {
            $barisData = $this->parse($isiCsv);
        } catch (CsvHeaderException $e) {
            return $this->hasilKosong($e->getMessage());
        }

        return $this->prosesBarisData($barisData, $buatAkun);
    }

    /**
     * Proses baris hasil parsing (CSV dan XLSX memakai jalur yang SAMA).
     *
     * @param  array<int, array{nama:string, alamat:string, rt:string, jawaban:array<int,string>}>  $barisData
     * @return array{banyak_import:int, banyak_gagal:int, banyak_skip:int,
     *               banyak_akun:int, baris:array<int,array>, error_header:?string}
     */
    public function prosesBarisData(array $barisData, bool $buatAkun = false): array
    {
        $this->laporan = [];
        $this->buatAkun = $buatAkun;

        if ($barisData === []) {
            return $this->hasilKosong('File tidak berisi baris data.');
        }

        DB::beginTransaction();

        try {
            $banyakImport = 0;
            $banyakGagal = 0;
            $banyakSkip = 0;
            $banyakAkun = 0;

            foreach ($barisData as $nomorBaris => $data) {
                try {
                    $hasil = $this->prosesBaris($data, $nomorBaris);

                    if ($hasil['aksi'] === 'import') {
                        $banyakImport++;
                    } else {
                        $banyakSkip++;
                    }

                    if ($hasil['akun_baru'] ?? false) {
                        $banyakAkun++;
                    }

                    $this->laporan[] = [
                        'baris' => $nomorBaris,
                        'nama' => $hasil['nama'] ?? '',
                        'alamat' => $hasil['alamat'] ?? '',
                        'rt' => $hasil['rt'] ?? '',
                        'status' => $hasil['aksi'] === 'import' ? 'import' : 'skip',
                        'detail' => $hasil['detail'] ?? '',
                        'username' => $hasil['username'] ?? null,
                        'password_awal' => $hasil['password_awal'] ?? null,
                    ];
                } catch (JawabanTidakDikenalException $e) {
                    $banyakGagal++;

                    $this->laporan[] = [
                        'baris' => $nomorBaris,
                        'nama' => $data['nama'] ?? '',
                        'alamat' => $data['alamat'] ?? '',
                        'rt' => $data['rt'] ?? '',
                        'status' => 'gagal',
                        'detail' => $e->getMessage(),
                        'username' => null,
                        'password_awal' => null,
                    ];
                } catch (\InvalidArgumentException $e) {
                    $banyakGagal++;

                    $this->laporan[] = [
                        'baris' => $nomorBaris,
                        'nama' => $data['nama'] ?? '',
                        'alamat' => $data['alamat'] ?? '',
                        'rt' => $data['rt'] ?? '',
                        'status' => 'gagal',
                        'detail' => $e->getMessage(),
                        'username' => null,
                        'password_awal' => null,
                    ];
                }
            }

            if ($banyakGagal > 0) {
                DB::rollBack();

                return [
                    'banyak_import' => 0,
                    'banyak_gagal' => $banyakGagal,
                    'banyak_skip' => $banyakSkip,
                    'banyak_akun' => 0,
                    'baris' => $this->laporan,
                    'error_header' => null,
                ];
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();

            throw $e;
        }

        return [
            'banyak_import' => $banyakImport,
            'banyak_gagal' => $banyakGagal,
            'banyak_skip' => $banyakSkip,
            'banyak_akun' => $banyakAkun,
            'baris' => $this->laporan,
            'error_header' => null,
        ];
    }

    // ────────────────────────────────────────────────────────────────────────
    // PARSING
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Parse CSV menjadi baris-asosiatif. Header divalidasi dan dipetakan ke
     * kunci kanonik ('nama', 'alamat', 'rt', lalu q1..q10 untuk kolom jawaban
     * tersisa dalam urutan kemunculannya).
     *
     * @return array<int, array{nama:string, alamat:string, rt:string, jawaban:array<int,string>}>
     *
     * @throws CsvHeaderException — kolom inti hilang / jumlah jawaban bukan 10
     */
    private function parse(string $isiCsv): array
    {
        $delimiter = substr_count($isiCsv, ';') > substr_count($isiCsv, ',') ? ';' : ',';

        $stream = fopen('php://temp', 'r+');
        fwrite($stream, $isiCsv);
        rewind($stream);

        $header = fgetcsv($stream, 0, $delimiter);

        if ($header === false) {
            fclose($stream);

            throw new CsvHeaderException('CSV tidak memiliki baris header.');
        }

        $peta = $this->petakanHeader(array_map(fn ($h) => (string) $h, $header));

        $barisData = [];
        $nomorBaris = 1; // baris fisik mulai dari 1 = header

        while (($sel = fgetcsv($stream, 0, $delimiter)) !== false) {
            $nomorBaris++;

            // Baris kosong murni (semua sel kosong) dilewati diam-diam.
            if ($sel === null || trim(implode('', $sel)) === '') {
                continue;
            }

            $barisData[$nomorBaris] = $this->barisDariSel(array_map(fn ($v) => (string) $v, $sel), $peta);
        }

        fclose($stream);

        return $barisData;
    }

    /**
     * Validasi header dan tentukan indeks kolom inti + kolom jawaban.
     *
     * Dipakai bersama oleh parser CSV dan XLSX supaya kedua format menerima
     * header yang sama dan menolak bentuk yang sama.
     *
     * @param  array<int, string>  $header
     * @return array{nama:int, alamat:int, rt:int, jawaban:array<int,int>}
     *
     * @throws CsvHeaderException
     */
    public function petakanHeader(array $header): array
    {
        $headerNormalized = array_map(
            fn ($h) => JawabanMapper::normalisasi(str_replace(':', '', (string) $h)),
            $header
        );

        $indexNama = array_search('nama', $headerNormalized, true);
        $indexAlamat = array_search('alamat', $headerNormalized, true);
        $indexRt = array_search('rt', $headerNormalized, true);

        if ($indexNama === false) {
            throw new CsvHeaderException('Header tidak memiliki kolom "NAMA".');
        }
        if ($indexAlamat === false) {
            throw new CsvHeaderException('Header tidak memiliki kolom "ALAMAT".');
        }
        if ($indexRt === false) {
            throw new CsvHeaderException('Header tidak memiliki kolom "RT".');
        }

        // Kolom jawaban = seluruh kolom selain inti (nama/alamat/rt) dan
        // timestamp, dalam urutan kemunculannya → q1..q10.
        $indeksInti = [$indexNama, $indexAlamat, $indexRt];
        $indeksJawaban = [];
        $indexTimestamp = array_search('timestamp', $headerNormalized, true);

        foreach ($headerNormalized as $i => $label) {
            if (in_array($i, $indeksInti, true) || $i === $indexTimestamp) {
                continue;
            }
            if ($label === '' || $label === null) {
                continue;
            }
            $indeksJawaban[] = $i;
        }

        if (count($indeksJawaban) !== 10) {
            throw new CsvHeaderException(
                'File wajib memuat tepat 10 kolom jawaban (q1–q10). Ditemukan '.count($indeksJawaban).' kolom jawaban.'
            );
        }

        return [
            'nama' => $indexNama,
            'alamat' => $indexAlamat,
            'rt' => $indexRt,
            'jawaban' => $indeksJawaban,
        ];
    }

    /**
     * Ubah satu baris sel menjadi baris kanonik memakai peta header.
     *
     * @param  array<int, string>  $sel
     * @param  array{nama:int, alamat:int, rt:int, jawaban:array<int,int>}  $peta
     * @return array{nama:string, alamat:string, rt:string, jawaban:array<int,string>}
     */
    public function barisDariSel(array $sel, array $peta): array
    {
        $ambil = fn (int $idx) => isset($sel[$idx]) ? trim((string) $sel[$idx]) : '';

        $jawaban = [];
        foreach ($peta['jawaban'] as $idx) {
            $jawaban[] = $ambil($idx);
        }

        return [
            'nama' => $ambil($peta['nama']),
            'alamat' => $ambil($peta['alamat']),
            'rt' => $ambil($peta['rt']),
            'jawaban' => $jawaban,
        ];
    }

    // ────────────────────────────────────────────────────────────────────────
    // PROSES SATU BARIS
    // ────────────────────────────────────────────────────────────────────────

    /**
     * @return array{aksi:'import'|'skip', nama:string, alamat:string, rt:string,
     *               detail:string, username:?string, password_awal:?string, akun_baru:bool}
     *
     * @throws \InvalidArgumentException     nama kosong / RT tidak valid
     * @throws JawabanTidakDikenalException jawaban tak dapat dipetakan
     */
    private function prosesBaris(array $data, int $nomorBaris): array
    {
        $nama = trim($data['nama']);
        $alamat = trim($data['alamat']);
        $rtMentah = trim($data['rt']);

        if ($nama === '') {
            throw new \InvalidArgumentException("Baris {$nomorBaris}: nama kosong — baris ditolak.");
        }

        $rt = RtFormatter::formatRt($rtMentah); // throws InvalidArgumentException
        $rtInt = RtFormatter::intValue($rtMentah);

        $jawabanMentah = [];
        foreach ($data['jawaban'] as $i => $nilai) {
            if (trim((string) $nilai) === '') {
                throw new JawabanTidakDikenalException([[
                    'key' => 'q'.($i + 1),
                    'kriteria' => $i + 1,
                    'jawaban' => '',
                    'alasan' => 'jawaban kosong pada kolom q'.($i + 1),
                ]]);
            }
            $jawabanMentah['q'.($i + 1)] = $nilai;
        }

        // Deduplikasi identik: nama + RT + alamat (normalisasi). Bukan key
        // nama saja — nama kembar di RT/alamat berbeda adalah rumah tangga
        // berbeda. Bila baris persis sama sudah ada, skip (import ulang aman,
        // tidak menggandakan dan tidak menimpa).
        //
        // Perbandingan WAJIB simetris. Sebelumnya sisi PHP memakai
        // mb_strtolower($nama) tanpa trim, sedangkan sisi SQL memakai
        // LOWER(TRIM(nama_lengkap)): kolom nama menyimpan spasi ekor dari CSV
        // ("Dwi purnomo "), sehingga "Dwi purnomo" dari file tidak pernah
        // dianggap sama dan impor ulang MENGGANDAKAN data. Kedua sisi sekarang
        // dinormalisasi lewat pembandingNorm()/normalisasiSql() yang setara.
        $existing = Warga::query()
            ->whereRaw($this->normalisasiSql('nama_lengkap').' = ?', [$this->pembandingNorm($nama)])
            ->whereRaw('CAST(rt AS UNSIGNED) = ?', [$rtInt])
            ->whereRaw($this->normalisasiSql("COALESCE(alamat, '')").' = ?', [$this->pembandingNorm($alamat)])
            ->first();

        // Lapis kedua: alamat yang ditulis berbeda untuk rumah yang sama.
        //
        // Data produksi berisi alamat yang TERPOTONG ("Jl.amir marsiah") untuk
        // baris yang di CSV berbunyi "Jl.amir marsiah no.85", dan sebagian CSV
        // membawa penanda "rt 1 rw 8" di dalam teks alamat. Tanpa lapis ini,
        // impor ulang dataset resmi membuat 33 warga duplikat (kejadian nyata).
        //
        // Aturan pengaman: pencocokan hanya dilakukan bila (nama, RT) itu
        // menunjuk TEPAT SATU baris lama. Kalau ada lebih dari satu — misalnya
        // dua rumah tangga bernama sama di RT yang sama — alamat tidak dipakai
        // untuk menebak, karena menggabungkan dua rumah tangga berbeda jauh
        // lebih merusak daripada membuat satu baris baru.
        if (! $existing) {
            $kandidat = Warga::query()
                ->whereRaw($this->normalisasiSql('nama_lengkap').' = ?', [$this->pembandingNorm($nama)])
                ->whereRaw('CAST(rt AS UNSIGNED) = ?', [$rtInt])
                ->get(['id_warga', 'nama_lengkap', 'alamat', 'rt']);

            if ($kandidat->count() === 1) {
                $lama = $kandidat->first();

                if ($this->alamatSama($this->alamatKanonik($alamat), $this->alamatKanonik($lama->alamat))) {
                    $existing = $lama;
                }
            }
        }

        if ($existing) {
            // Impor ulang: data tidak ditimpa, tetapi warga lama yang belum
            // punya akun (hasil impor sebelum fitur ini) tetap dilengkapi akun.
            $akun = $this->buatAkun ? $this->pastikanAkun($existing) : $this->akunKosong();

            return [
                'aksi' => 'skip',
                'nama' => $nama,
                'alamat' => $alamat,
                'rt' => $rt,
                'detail' => $akun['akun_baru']
                    ? 'Data identik sudah ada; akun warga dibuat otomatis.'
                    : 'Baris identik sudah ada (nama + RT + alamat sama); dilewati.',
                'username' => $akun['username'],
                'password_awal' => $akun['password_awal'],
                'akun_baru' => $akun['akun_baru'],
            ];
        }

        $warga = Warga::create([
            'nama_lengkap' => $nama,
            'alamat' => $alamat,
            'rt' => $rt,
            'rw' => '008',
        ]);

        $pengajuan = Pengajuan::create([
            'id_warga' => $warga->id_warga,
            'status' => 'menunggu', // P0-04: import TIDAK pernah auto-approve
            'jawaban_mentah' => json_encode($jawabanMentah),
        ]);

        // P0-01: mapping wajib sukses 100% atau baris gagal (atomic).
        PenilaianAssembler::bangun($pengajuan->id_pengajuan, $jawabanMentah, strict: true);

        $akun = $this->buatAkun ? $this->pastikanAkun($warga) : $this->akunKosong();

        return [
            'aksi' => 'import',
            'nama' => $nama,
            'alamat' => $alamat,
            'rt' => $rt,
            'detail' => $akun['akun_baru']
                ? 'Data warga + pengajuan (menunggu) + akun login dibuat.'
                : 'Data warga + pengajuan (menunggu) dibuat.',
            'username' => $akun['username'],
            'password_awal' => $akun['password_awal'],
            'akun_baru' => $akun['akun_baru'],
        ];
    }

    /**
     * Normalisasi teks untuk PERBANDINGAN dedup — sisi PHP.
     *
     * Harus menghasilkan bentuk yang sama dengan normalisasiSql() di sisi
     * database, kalau tidak dedup jadi sepihak dan impor ulang menggandakan
     * data: huruf kecil, semua whitespace (spasi/tab/newline) diringkas jadi
     * satu spasi, spasi di ujung dibuang.
     */
    public function pembandingNorm(?string $teks): string
    {
        $s = mb_strtolower((string) $teks, 'UTF-8');
        // \s di mode /u mencakup spasi, tab, newline, dan NBSP.
        $s = preg_replace('/[\s\x{00A0}]+/u', ' ', $s) ?? $s;

        return trim($s);
    }

    /**
     * Bentuk kanonik alamat untuk perbandingan antar-penulisan.
     *
     * Membuang penanda wilayah yang sering ikut tertulis di kolom alamat
     * ("rt 1 rw 8", "rt01/08", "Rw.08/03"), tanda baca, dan spasi berlebih —
     * semuanya bagian yang sama sekali tidak mengubah rumah mana yang dimaksud.
     * Nomor rumah SENGAJA dipertahankan karena itu yang membedakan dua rumah
     * di jalan yang sama.
     */
    public function alamatKanonik(?string $alamat): string
    {
        $s = $this->pembandingNorm($alamat);

        // Tanda baca jadi pemisah LEBIH DULU, supaya "Rw.08/03" dan "no.65"
        // terbaca sebagai "rw 08 03" dan "no 65". Kalau urutannya dibalik,
        // titik pada "Rw." membuat pola penanda wilayah tidak pernah cocok.
        $s = preg_replace('/[^a-z0-9]+/u', ' ', $s) ?? $s;

        // "rt 3", "rt 03 08", "rt01/08" → dibuang (tanda "/" sudah jadi spasi).
        $s = preg_replace('/\brt\s*0?\d+(\s+0?\d+)?\b/u', ' ', $s) ?? $s;
        // "rw 8", "rw 08", "rw 08 03" → dibuang.
        $s = preg_replace('/\brw\s*0?\d+(\s+0?\d+)?\b/u', ' ', $s) ?? $s;

        return trim(preg_replace('/\s+/u', ' ', $s) ?? $s);
    }

    /**
     * Apakah dua alamat kanonik menunjuk rumah yang sama?
     *
     * Selain bentuk yang sama persis, diterima juga dua kasus yang murni
     * perbedaan cara menulis — bukan rumah yang berbeda:
     *
     *  1. Selisihnya hanya nomor/nomor blok
     *     ("jl amir marsiah" vs "jl amir marsiah no 85").
     *  2. Selisihnya hanya keterangan wilayah administratif
     *     ("jl h amir marsiah" vs "jl h amir marsiah kel meruyung kec limo").
     *
     * Pemanggil WAJIB sudah memastikan (nama, RT) hanya menunjuk satu baris;
     * lihat prosesBaris(). Nomor rumah yang berbeda TIDAK dianggap sama.
     */
    public function alamatSama(string $a, string $b): bool
    {
        if ($a === $b) {
            return true;
        }
        if ($a === '' || $b === '') {
            return false;
        }

        [$pendek, $panjang] = mb_strlen($a) <= mb_strlen($b) ? [$a, $b] : [$b, $a];

        if (! str_starts_with($panjang, $pendek.' ')) {
            return false;
        }

        // Bandingkan nomor rumah lebih dulu: kalau keduanya menyebut nomor dan
        // nomornya berbeda, itu rumah yang berbeda walau awalannya sama.
        $nomorPendek = $this->nomorRumah($pendek);
        $nomorPanjang = $this->nomorRumah($panjang);

        if ($nomorPendek !== null && $nomorPanjang !== null && $nomorPendek !== $nomorPanjang) {
            return false;
        }

        $sisa = substr($panjang, mb_strlen($pendek) + 1);

        // (1) sisa berupa nomor rumah yang tidak disebut alamat pendek
        if ($nomorPendek === null && preg_match('/^(no|nomor|blok|blk)\b/u', $sisa)) {
            return true;
        }

        // (2) sisa hanya keterangan wilayah administratif
        if (preg_match('/^(rt|rw|kel|kelurahan|kec|kecamatan|kota|kab|kabupaten|desa|dsn|dusun)\b/u', $sisa)) {
            return true;
        }

        return false;
    }

    /** Nomor rumah yang tertulis di alamat, mis. "no 85" → "85". */
    private function nomorRumah(string $alamatKanonik): ?string
    {
        if (preg_match('/(?:\bno|\bnomor|\bblok|\bblk)\s*([0-9]+[a-z]?)/u', $alamatKanonik, $m)) {
            return $m[1];
        }

        return null;
    }

    /**
     * Ekspresi SQL yang setara dengan pembandingNorm() untuk satu kolom.
     *
     * Dipakai agar kolom yang menyimpan spasi ganda/ekor dari CSV lama tetap
     * dibandingkan pada bentuk yang sama dengan baris baru.
     */
    private function normalisasiSql(string $kolom): string
    {
        // TRIM + regex pengganti spasi beruntun. REPLACE berulang dipakai agar
        // tetap jalan di MySQL 8 maupun MariaDB (REGEXP_REPLACE baru ada di
        // MySQL 8.0.4 dan tidak portabel ke suite tes SQLite).
        $ekspresi = "TRIM(LOWER({$kolom}))";
        for ($i = 0; $i < 4; $i++) {
            $ekspresi = "REPLACE({$ekspresi}, '  ', ' ')";
        }

        return "(TRIM({$ekspresi}))";
    }

    /**
     * Pastikan satu warga punya akun login (aturan ada di App\Services\AkunWarga).
     *
     * @return array{username:?string, password_awal:?string, akun_baru:bool}
     */
    private function pastikanAkun(Warga $warga): array
    {
        return (new AkunWarga)->pastikan($warga);
    }

    /** @return array{username:null, password_awal:null, akun_baru:false} */
    private function akunKosong(): array
    {
        return ['username' => null, 'password_awal' => null, 'akun_baru' => false];
    }

    /** @return array{banyak_import:int, banyak_gagal:int, banyak_skip:int,
     *                banyak_akun:int, baris:array<int,array>, error_header:string} */
    private function hasilKosong(string $pesan): array
    {
        return [
            'banyak_import' => 0,
            'banyak_gagal' => 0,
            'banyak_skip' => 0,
            'banyak_akun' => 0,
            'baris' => [],
            'error_header' => $pesan,
        ];
    }
}

class CsvHeaderException extends \RuntimeException
{
}
