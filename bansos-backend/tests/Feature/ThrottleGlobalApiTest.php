<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * R1 — throttle global grup api.
 *
 * Dashboard sah memanggil banyak endpoint saat dibuka, jadi batas harus
 * longgar. Yang diuji di sini adalah batas itu benar-benar terpasang dan
 * memutus gelombang panggilan yang tidak wajar.
 */
class ThrottleGlobalApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_endpoint_ringan_ikut_dibatasi_setelah_batas_terlampaui(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'username' => 'admin_throttle',
            'password' => bcrypt('secret'),
            'role' => 'admin',
            'rt' => null,
        ]);

        Sanctum::actingAs($admin);

        // Batas 120/menit; panggil sampai melewatinya.
        for ($i = 0; $i < 120; $i++) {
            $this->getJson('/api/kriteria')->assertStatus(200);
        }

        $this->getJson('/api/kriteria')->assertStatus(429);
    }
}
