<?php

namespace Tests\Feature;

use App\Models\Pengajuan;
use App\Models\Penilaian;
use App\Models\User;
use App\Models\Warga;
use Database\Seeders\KriteriaSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Regresi tiga cacat yang ditemukan pada audit 29 November 2026.
 *
 * 1. POST /api/users (layar Kelola Akun Admin) membuat akun warga tanpa baris
 *    `warga` dan tanpa id_warga → akun tidak pernah bisa mengirim kuesioner
 *    (409) dan tidak muncul di Database Warga.
 * 2. POST /api/admin/fix-data mode=dry-run benar-benar MENULIS ulang tabel
 *    penilaian karena PenilaianAssembler::bangun() selalu menghapus + menyisip.
 * 3. RT dengan bentuk RT lama ('1') harus tetap boleh membaca chat warga
 *    wilayahnya ('001') — mengunci perilaku ini supaya tidak pernah regresi.
 */
class AuditRegresiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(KriteriaSeeder::class);
    }

    private function admin(): User
    {
        $admin = User::create([
            'name' => 'Administrator',
            'username' => 'admin',
            'password' => bcrypt('secret'),
            'role' => 'admin',
        ]);

        Sanctum::actingAs($admin);

        return $admin;
    }

    private function jawabanLengkap(): array
    {
        return [
            'q1' => '> 3 KK',
            'q2' => '5 Orang',
            'q3' => 'SD',
            'q4' => '2 Orang',
            'q5' => '400 - 700 Ribu',
            'q6' => '< 400 Ribu',
            'q7' => 'Sewa < 1 Juta',
            'q8' => 'PDAM Terbatas',
            'q9' => 'Listrik 450 watt',
            'q10' => 'Sepeda Motor 1 Buah, dalam Kondisi Baik',
        ];
    }

    /** Header CSV sesuai formulir resmi (dipisah titik koma). */
    private function header(): string
    {
        return 'Timestamp;NAMA : ;ALAMAT :;JUMLAH KARTU KELUARGA (KK) DALAM SATU RUMAH : ;'
            .'JUMLAH ANGGOTA KELUARGA DALAM SATU RUMAH : ;PENDIDIKAN KEPALA KELUARGA : ;'
            .'JUMLAH ANGGOTA KELUARGA MASIH SEKOLAH/KULIAH : ;PENGELUARAN BULANAN 1 RUMAH : ;'
            .'PENGHASILAN BULANAN DALAM 1 RUMAH : ;STATUS KEPEMILIKAN RUMAH : ;'
            .'SUMBER AIR BERSIH :;SUMBER PENERANGAN RUMAH :;TRANSPORTASI YANG DIGUNAKAN : ;RT';
    }

    // ── 1. Akun warga buatan Admin wajib tertaut identitas warga ────────────

    public function test_admin_membuat_akun_warga_langsung_tertaut_dan_bisa_mengajukan(): void
    {
        $this->admin();

        $res = $this->postJson('/api/users', [
            'name' => 'Warga Baru Admin',
            'username' => 'wargabaru',
            'password' => 'rahasia123',
            'role' => 'warga',
            'rt' => '1',
            'alamat' => 'Jl. Uji No. 1',
        ])->assertStatus(201);

        $idWarga = $res->json('data.id_warga');
        $this->assertNotNull($idWarga, 'Akun warga wajib punya id_warga, bukan akun yatim.');

        $warga = Warga::findOrFail($idWarga);
        $this->assertSame('Warga Baru Admin', $warga->nama_lengkap);
        $this->assertSame('001', $warga->rt, 'RT disimpan dalam bentuk kanonik 3 digit.');

        // Akun benar-benar bisa dipakai mengirim kuesioner (dulu 409).
        Sanctum::actingAs(User::where('username', 'wargabaru')->firstOrFail());

        $this->postJson('/api/warga/pengajuan', [
            'alamat' => 'Jl. Uji No. 1',
            'rt' => '1',
            'jawaban_mentah' => $this->jawabanLengkap(),
        ])->assertOk()->assertJsonPath('success', true);

        $this->assertSame(1, Pengajuan::where('id_warga', $idWarga)->count());
    }

    public function test_akun_warga_tanpa_rt_ditolak_422(): void
    {
        $this->admin();

        $this->postJson('/api/users', [
            'name' => 'Tanpa RT',
            'username' => 'tanpart',
            'password' => 'rahasia123',
            'role' => 'warga',
        ])->assertStatus(422)->assertJsonValidationErrors('rt');

        $this->assertSame(0, Warga::count(), 'Tidak ada baris warga yang tertinggal.');
        $this->assertSame(0, User::where('username', 'tanpart')->count());
    }

    public function test_admin_tidak_bisa_menghapus_akunnya_sendiri(): void
    {
        $admin = $this->admin();

        $this->deleteJson("/api/users/{$admin->id}")->assertStatus(422);

        $this->assertNotNull($admin->fresh(), 'Akun admin terakhir tidak boleh hilang.');
    }

    // ── 2. fix-data dry-run tidak boleh menulis ─────────────────────────────

    public function test_fix_data_dry_run_tidak_menyentuh_tabel_penilaian(): void
    {
        $this->admin();

        $warga = Warga::create([
            'nama_lengkap' => 'Warga Dry Run',
            'alamat' => 'Alamat',
            'rt' => '001',
            'rw' => '008',
        ]);

        $pengajuan = Pengajuan::create([
            'id_warga' => $warga->id_warga,
            'status' => 'disetujui',
            'jawaban_mentah' => json_encode($this->jawabanLengkap()),
        ]);

        $this->postJson('/api/admin/fix-data', ['mode' => 'apply'])->assertOk();
        $this->assertSame(10, Penilaian::where('id_pengajuan', $pengajuan->id_pengajuan)->count());

        $idsSebelum = DB::table('penilaian')
            ->where('id_pengajuan', $pengajuan->id_pengajuan)
            ->orderBy('id_penilaian')
            ->pluck('id_penilaian')
            ->all();

        $this->postJson('/api/admin/fix-data', ['mode' => 'dry-run'])
            ->assertOk()
            ->assertJsonPath('count_ok', 1);

        $idsSesudah = DB::table('penilaian')
            ->where('id_pengajuan', $pengajuan->id_pengajuan)
            ->orderBy('id_penilaian')
            ->pluck('id_penilaian')
            ->all();

        $this->assertSame($idsSebelum, $idsSesudah, 'Dry-run tidak boleh menulis ulang baris penilaian.');
    }

    // ── 3. Chat RT: perbandingan wilayah lewat cast (int) ───────────────────

    public function test_rt_dengan_format_rt_01_tetap_boleh_membaca_chat_wilayahnya(): void
    {
        $warga = Warga::create([
            'nama_lengkap' => 'Warga Chat',
            'alamat' => 'Alamat',
            'rt' => '001',
            'rw' => '008',
        ]);

        $pengajuan = Pengajuan::create([
            'id_warga' => $warga->id_warga,
            'status' => 'menunggu',
            'jawaban_mentah' => json_encode($this->jawabanLengkap()),
        ]);

        // '1' (data lama) vs '001' (kanonik) harus dianggap RT yang sama.
        $rt = User::create([
            'name' => 'Ketua RT 01',
            'username' => 'rt01',
            'password' => bcrypt('secret'),
            'role' => 'rt',
            'rt' => '1',
        ]);

        Sanctum::actingAs($rt);

        $this->getJson("/api/chat/{$pengajuan->id_pengajuan}")
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_rt_tidak_boleh_membaca_chat_wilayah_lain(): void
    {
        $warga = Warga::create([
            'nama_lengkap' => 'Warga Chat Lain',
            'alamat' => 'Alamat',
            'rt' => '003',
            'rw' => '008',
        ]);

        $pengajuan = Pengajuan::create([
            'id_warga' => $warga->id_warga,
            'status' => 'menunggu',
            'jawaban_mentah' => json_encode($this->jawabanLengkap()),
        ]);

        $rt = User::create([
            'name' => 'Ketua RT 01',
            'username' => 'rt01',
            'password' => bcrypt('secret'),
            'role' => 'rt',
            'rt' => '001',
        ]);

        Sanctum::actingAs($rt);

        $this->getJson("/api/chat/{$pengajuan->id_pengajuan}")->assertStatus(403);
    }

    // ── 4. Dedup import harus simetris (bug produksi 29 Nov 2026) ───────────

    /**
     * Produksi menyimpan kolom dari CSV lama apa adanya: nama berakhir spasi
     * ("Dwi purnomo ") dan alamat bisa berisi spasi ganda. Query dedup lama
     * memakai LOWER(TRIM(kolom)) di SQL tetapi mb_strtolower($nilai) tanpa
     * trim di PHP, sehingga baris yang sama dari file TIDAK dikenali dan impor
     * ulang menggandakan warga (kejadian nyata: 33 duplikat di produksi).
     */
    public function test_import_ulang_tidak_menggandakan_walau_kolom_menyimpan_spasi_ekor(): void
    {
        // Warga lama tersimpan dengan spasi ekor & spasi ganda, seperti di produksi.
        Warga::create([
            'nama_lengkap' => 'Dwi purnomo ',
            'alamat' => 'Jl.amir  marsiah ',
            'rt' => '003',
            'rw' => '008',
        ]);

        $this->admin();

        $csv = $this->header()."\r\n"
            ."2026-04-14 21:43:42;Dwi purnomo;Jl.amir marsiah;1 KK;4 ORANG;SD;Tidak Ada;"
            ."400 - 700 Ribu;< 400 Ribu;Sewa < 1 Juta;Sumur Milik Sendiri;Listrik 450 watt;"
            ."Sepeda Motor 1 Buah, dalam Kondisi Baik;3\r\n";

        $file = \Illuminate\Http\UploadedFile::fake()->createWithContent('data_warga.csv', $csv);

        $this->postJson('/api/admin/pengajuan/import', ['file' => $file])
            ->assertOk()
            ->assertJsonPath('banyak_import', 0)
            ->assertJsonPath('banyak_skip', 1);

        $this->assertSame(1, Warga::count(), 'Baris identik tidak boleh digandakan meski spasi berbeda.');
    }

    public function test_pembanding_norm_setara_dengan_normalisasi_sql(): void
    {
        $importer = new \App\Services\CsvImporter;

        // Spasi ekor, huruf besar, dan spasi beruntun harus jadi bentuk yang sama.
        foreach (['Dwi purnomo ', 'DWI PURNOMO', "Dwi\tPurnomo", '  Dwi  purnomo  '] as $varian) {
            $this->assertSame('dwi purnomo', $importer->pembandingNorm($varian));
        }

        // Alamat yang isinya berbeda memang tidak boleh dianggap sama.
        $this->assertNotSame(
            $importer->pembandingNorm('Jl.amir marsiah'),
            $importer->pembandingNorm('Jl.amir marsiah no.85')
        );
    }

    public function test_alamat_kanonik_membuang_penanda_wilayah_dan_tanda_baca(): void
    {
        $importer = new \App\Services\CsvImporter;

        // Penanda RT/RW di dalam teks alamat bukan bagian dari alamatnya.
        $this->assertSame('jl meruyung', $importer->alamatKanonik('JL.Meruyung rt01/08'));
        $this->assertSame('jl meruyung limo', $importer->alamatKanonik('Jl. meruyung limo '));
        // "Rw.08/03" dibuang, nomor rumah dipertahankan.
        $this->assertSame('jl amirmarsiah no 65', $importer->alamatKanonik('Jl.Amirmarsiah Rw.08/03 no.65'));

        // Nomor rumah dipertahankan — itu yang membedakan dua rumah.
        $this->assertSame('jl meruyung limo no 24', $importer->alamatKanonik('Jl. meruyung limo no 24 rt 1 rw 8'));
        $this->assertSame('jl h amir marsiah kel meruyung kec limo kota depok',
            $importer->alamatKanonik('Jl.H. Amir Marsiah Rt 03/08 Kel.Meruyung,Kec.Limo Kota Depok'));
    }

    public function test_alamat_sama_hanya_untuk_perbedaan_penulisan(): void
    {
        $importer = new \App\Services\CsvImporter;

        // Sama: alamat terpotong + nomor rumah, dan keterangan wilayah.
        $this->assertTrue($importer->alamatSama('jl amir marsiah', 'jl amir marsiah no 85'));
        $this->assertTrue($importer->alamatSama('jl h amir marsiah', 'jl h amir marsiah kel meruyung kec limo'));
        $this->assertTrue($importer->alamatSama('jl meruyung limo', 'jl meruyung limo'));

        // Beda: nomor rumah berbeda → rumah berbeda.
        $this->assertFalse($importer->alamatSama('jl meruyung limo no 24', 'jl meruyung limo no 83'));
        // Beda: nama jalan/daerah berbeda.
        $this->assertFalse($importer->alamatSama('jl meruyung limo', 'jl meruyung limo baru'));
        // Beda: bukan awalan satu sama lain.
        $this->assertFalse($importer->alamatSama('jl musholah al mar', 'jl musholah al mardotilah'));
    }

    /**
     * Simulasi produksi: dataset produksi berisi alamat terpotong & bertanda
     * "rt 01/08", sedangkan CSV resmi memakai penulisan lengkap. Impor ulang
     * CSV itu tidak boleh membuat baris baru untuk rumah yang sama.
     */
    public function test_impor_ulang_dataset_resmi_tidak_menggandakan_warga_yang_sudah_ada(): void
    {
        // Persis seperti produksi: satu rumah yang alamatnya terpotong.
        Warga::create([
            'nama_lengkap' => 'Kasidin',
            'alamat' => 'Jl.H. Amir Marsiah ',
            'rt' => '003',
            'rw' => '008',
        ]);
        // Dan satu yang alamatnya hanya beda penanda wilayah di CSV.
        Warga::create([
            'nama_lengkap' => 'Siti Laeli Musarofah',
            'alamat' => 'jl.Meruyung Raya ',
            'rt' => '001',
            'rw' => '008',
        ]);

        $this->admin();

        $baris = fn (string $nama, string $alamat, string $rt) => "2026-04-14 21:43:42;{$nama};{$alamat};"
            .'1 KK;4 ORANG;SD;Tidak Ada;400 - 700 Ribu;< 400 Ribu;Sewa < 1 Juta;Sumur Milik Sendiri;'
            ."Listrik 450 watt;Sepeda Motor 1 Buah, dalam Kondisi Baik;{$rt}";

        $csv = $this->header()."\r\n"
            .$baris('Kasidin', 'Jl.H. Amir Marsiah Rt 03/08 Kel.Meruyung,Kec.Limo Kota Depok', '3')."\r\n"
            .$baris('Siti Laeli Musarofah', 'jl.Meruyung Raya rt01/08', '1')."\r\n";

        $file = \Illuminate\Http\UploadedFile::fake()->createWithContent('data_warga.csv', $csv);

        $this->postJson('/api/admin/pengajuan/import', ['file' => $file])
            ->assertOk()
            ->assertJsonPath('banyak_import', 0)
            ->assertJsonPath('banyak_skip', 2);

        $this->assertSame(2, Warga::count(), 'Tidak boleh ada warga baru untuk rumah yang sudah tercatat.');
    }
}
