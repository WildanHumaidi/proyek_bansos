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
}
