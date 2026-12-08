<?php

namespace Tests\Feature;

use App\Models\Kriteria;
use App\Models\SubKriteria;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Endpoint publik daftar kriteria untuk landing page.
 *
 * Dua hal yang diuji dan keduanya penting:
 *  1. endpoint ini bisa diakses TANPA token (pengunjung belum punya akun);
 *  2. ia TIDAK membocorkan arah penilaian (benefit/cost), karena arah itu bisa
 *     dipakai warga untuk mengatur jawaban supaya skornya maksimal.
 */
class KriteriaPublikTest extends TestCase
{
    use RefreshDatabase;

    private function buatKriteria(): void
    {
        $seeder = new \Database\Seeders\KriteriaSeeder;
        $seeder->run();
    }

    public function test_bisa_diakses_tanpa_token(): void
    {
        $this->buatKriteria();

        $this->getJson('/api/kriteria-publik')
            ->assertStatus(200)
            ->assertJsonPath('success', true);
    }

    public function test_mengembalikan_sepuluh_kriteria_berurutan(): void
    {
        $this->buatKriteria();

        $respons = $this->getJson('/api/kriteria-publik')->json();

        $this->assertCount(10, $respons['data']);
        $this->assertSame(10, $respons['meta']['jumlah_kriteria']);
        $this->assertSame('Jumlah KK dalam 1 Rumah', $respons['data'][0]['nama']);
        $this->assertSame('Transportasi', $respons['data'][9]['nama']);
    }

    public function test_tidak_membocorkan_arah_penilaian(): void
    {
        $this->buatKriteria();

        $respons = $this->getJson('/api/kriteria-publik');
        $isi = $respons->getContent();

        // Kata "benefit"/"cost" tidak boleh muncul sama sekali di respons.
        $this->assertStringNotContainsString('benefit', $isi);
        $this->assertStringNotContainsString('cost', $isi);

        // Setiap item hanya boleh membawa empat kunci ini.
        foreach ($respons->json('data') as $item) {
            $this->assertSame(
                ['id', 'nama', 'bobot', 'jumlah_pilihan'],
                array_keys($item)
            );
        }
    }

    public function test_meta_menyatakan_bobot_seragam(): void
    {
        $this->buatKriteria();

        $meta = $this->getJson('/api/kriteria-publik')->json('meta');

        $this->assertTrue($meta['bobot_seragam']);
        $this->assertEqualsWithDelta(100, $meta['total_bobot'], 0.001);
    }

    public function test_meta_berubah_bila_bobot_tidak_seragam(): void
    {
        $this->buatKriteria();

        // Ubah satu bobot: total tetap 100, tapi tidak lagi seragam.
        $pertama = Kriteria::orderBy('id_kriteria')->first();
        $kedua = Kriteria::orderBy('id_kriteria')->skip(1)->first();
        $pertama->update(['bobot' => 15]);
        $kedua->update(['bobot' => 5]);

        $meta = $this->getJson('/api/kriteria-publik')->json('meta');

        $this->assertFalse($meta['bobot_seragam']);
    }

    public function test_jumlah_pilihan_mengikuti_jumlah_sub_kriteria(): void
    {
        $this->buatKriteria();

        $data = $this->getJson('/api/kriteria-publik')->json('data');

        foreach ($data as $item) {
            $this->assertSame(
                SubKriteria::where('id_kriteria', $item['id'])->count(),
                $item['jumlah_pilihan']
            );
        }
    }
}