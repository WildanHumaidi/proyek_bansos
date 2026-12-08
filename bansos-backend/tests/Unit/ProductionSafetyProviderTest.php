<?php

namespace Tests\Unit;

use App\Providers\ProductionSafetyProvider;
use PHPUnit\Framework\TestCase;

/**
 * B1 — guard startup: produksi tidak boleh boot dengan debug aktif.
 */
class ProductionSafetyProviderTest extends TestCase
{
    public function test_produksi_dengan_debug_true_ditolak(): void
    {
        foreach (['true', '1', true, 1] as $nilai) {
            $this->assertTrue(
                ProductionSafetyProvider::konfigurasiTidakAman('production', $nilai),
                'Nilai debug '.var_export($nilai, true).' harus dianggap berbahaya di produksi.'
            );
        }
    }

    public function test_produksi_dengan_debug_false_aman(): void
    {
        foreach (['false', '0', false, 0, null, ''] as $nilai) {
            $this->assertFalse(
                ProductionSafetyProvider::konfigurasiTidakAman('production', $nilai),
                'Nilai debug '.var_export($nilai, true).' tidak boleh memblokir produksi.'
            );
        }
    }

    public function test_lingkungan_lokal_bebas_debug(): void
    {
        foreach (['local', 'testing', 'staging'] as $env) {
            $this->assertFalse(
                ProductionSafetyProvider::konfigurasiTidakAman($env, 'true'),
                "APP_DEBUG=true di lingkungan {$env} adalah wajar dan tidak boleh memblokir boot."
            );
        }
    }
}
