<?php

namespace App\Providers;

use RuntimeException;
use Illuminate\Support\ServiceProvider;

/**
 * B1 — menolak boot bila konfigurasi produksi membocorkan detail internal.
 *
 * `APP_DEBUG=true` menampilkan stack trace lengkap — kredensial DB, path
 * server, cuplikan query — pada setiap respons 500. Di lingkungan lokal itu
 * berguna; di produksi itu kebocoran. Pemeriksaan ini hanya aktif saat
 * `APP_ENV=production`, sehingga alur pengembangan tidak terganggu, dan
 * sengaja dibuat sebagai kegagalan keras (boot berhenti) supaya tidak ada
 * deploy yang diam-diam lolos membawa debug aktif.
 */
class ProductionSafetyProvider extends ServiceProvider
{
    public const PESAN = 'APP_DEBUG=true terdeteksi saat APP_ENV=production. '
        .'Ubah APP_DEBUG=false di .env sebelum menjalankan aplikasi di produksi.';

    public function boot(): void
    {
        if (static::konfigurasiTidakAman((string) $this->app->environment(), config('app.debug'))) {
            throw new RuntimeException(static::PESAN);
        }
    }

    /**
     * Apakah kombinasi environment + debug ini berbahaya untuk dijalankan?
     *
     * Dipisah dari boot() supaya bisa diuji tanpa mem-boot aplikasi penuh.
     */
    public static function konfigurasiTidakAman(string $environment, mixed $debug): bool
    {
        return $environment === 'production'
            && filter_var($debug, FILTER_VALIDATE_BOOL);
    }
}
