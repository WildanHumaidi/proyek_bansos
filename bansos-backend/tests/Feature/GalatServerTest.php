<?php

namespace Tests\Feature;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

/**
 * B2 — respons 500 tidak boleh membocorkan isi exception.
 *
 * Yang diuji adalah helper `galatServer()`: pesan klien harus generik,
 * request_id harus ada dan konsisten dengan header, sedangkan detail asli
 * tetap tercatat di log supaya operator bisa menelusurinya.
 */
class GalatServerTest extends TestCase
{
    /** Controller konkret hanya untuk membuka akses ke protected helper. */
    private function panggil(Request $request, \Throwable $e): \Illuminate\Http\JsonResponse
    {
        $controller = new class extends Controller
        {
            public function jalankan(\Throwable $e, Request $request)
            {
                return $this->galatServer($e, $request, 'uji');
            }
        };

        return $controller->jalankan($e, $request);
    }

    public function test_pesan_exception_tidak_sampai_ke_klien(): void
    {
        $rahasia = "SQLSTATE[42S02]: Base table or view not found: 1146 Table 'bansos.rahasia_internal' doesn't exist";
        $request = Request::create('/api/admin/pengajuan', 'GET');

        $response = $this->panggil($request, new \RuntimeException($rahasia));
        $payload = $response->getData(true);

        $this->assertSame(500, $response->getStatusCode());
        $this->assertFalse($payload['success']);
        $this->assertStringNotContainsString('rahasia_internal', $payload['message']);
        $this->assertStringNotContainsString('SQLSTATE', $payload['message']);
        $this->assertStringNotContainsString('rahasia_internal', json_encode($payload));
    }

    public function test_klien_menerima_request_id_yang_sama_dengan_header(): void
    {
        $request = Request::create('/api/admin/pengajuan', 'GET');

        $response = $this->panggil($request, new \RuntimeException('gagal'));
        $payload = $response->getData(true);

        $this->assertArrayHasKey('request_id', $payload);
        $this->assertNotEmpty($payload['request_id']);
        $this->assertSame($payload['request_id'], $response->headers->get('X-Request-Id'));
    }

    public function test_request_id_dari_klien_dipakai_ulang_untuk_korelasi(): void
    {
        $request = Request::create('/api/admin/pengajuan', 'GET');
        $request->headers->set('X-Request-Id', 'trace-abc-123');

        $response = $this->panggil($request, new \RuntimeException('gagal'));

        $this->assertSame('trace-abc-123', $response->getData(true)['request_id']);
    }

    public function test_detail_asli_tetap_tercatat_di_log(): void
    {
        Log::spy();

        $request = Request::create('/api/admin/pengajuan', 'GET');
        $this->panggil($request, new \RuntimeException('detail-penting-untuk-operator'));

        Log::shouldHaveReceived('error')
            ->withArgs(function (string $pesan, array $konteks) {
                return str_contains($konteks['message'] ?? '', 'detail-penting-untuk-operator')
                    && ($konteks['exception'] ?? '') === \RuntimeException::class;
            })
            ->once();
    }
}
