<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

abstract class Controller
{
    /**
     * B2 — respons 500 yang tidak membocorkan isi exception ke klien.
     *
     * Pesan mentah `$e->getMessage()` dari QueryException/PDO memuat nama
     * tabel, kolom, kadang nilai data. Detail lengkap masuk log server;
     * klien hanya menerima pesan generik + request_id untuk korelasi saat
     * melapor. request_id juga dikirim sebagai header X-Request-Id.
     */
    protected function galatServer(Throwable $e, ?Request $request = null, string $konteks = ''): JsonResponse
    {
        $request ??= request();

        $requestId = $request?->headers->get('X-Request-Id')
            ?: (string) Str::uuid();

        Log::error(trim('Gagal memproses permintaan. '.$konteks), [
            'request_id' => $requestId,
            'exception' => $e::class,
            'message' => $e->getMessage(),
            'file' => $e->getFile().':'.$e->getLine(),
            'method' => $request?->method(),
            'path' => $request?->path(),
            'user_id' => $request?->user()?->getAuthIdentifier(),
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Terjadi kesalahan pada server. Silakan coba lagi; '
                .'jika terus terjadi, laporkan kode berikut kepada admin.',
            'request_id' => $requestId,
        ], 500)->header('X-Request-Id', $requestId);
    }
}
