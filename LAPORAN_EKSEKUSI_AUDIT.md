# Eksekusi Perbaikan Audit — 8 Desember 2026

Sumber: AI_AUDIT_2026-12-08.md. Urutan dikerjakan sesuai rekomendasi laporan.

## Selesai & terverifikasi

| Item | Perubahan | Bukti |
|---|---|---|
| B1 | `ProductionSafetyProvider` menolak boot bila `APP_ENV=production` + `APP_DEBUG=true` | `APP_ENV=production APP_DEBUG=true php artisan --version` → RuntimeException; `... APP_DEBUG=false` → Laravel 12.74.0. 3 test unit. |
| B2 | 14 titik `500` tidak lagi mengirim `$e->getMessage()`; helper `Controller::galatServer()` | Pesan generik + `request_id`; detail masuk log. `GalatServerTest` 4 test. grep 500-mentah: 0. |
| R1 | `throttleApi('api')` 120/menit per pengguna | `ThrottleGlobalApiTest`: panggilan ke-121 → 429. Rute berat tetap lebih ketat. |
| R3 | axios `timeout: 15000`, pesan jaringan ramah; import 120 dtk, export 60 dtk | `api.test.js` + build sukses. |
| S1 | `--bh-ink-4` #64748b→#5b6b80 (5.07:1); `--bh-line-strong` #a9c7f0→#72879f (3.70:1); 35 nilai lepas diselaraskan di 10 berkas | Hitungan WCAG dihitung ulang, bukan dikira. |
| R2 | `GalatBoundary` di App.jsx + Vitest/Testing Library | `npm test` 7 test lulus; lint 0 error; build 0 error. |

Regresi penuh: `php artisan test` → **183 passed (3440 assertions)**, 25.6s.

## Belum selesai

- **B3** backup terjadwal: skrip `deploy/backup-db.sh` ada dan backup harian NYATA jalan di VPS
  (`/var/backups/bansos-db/bansos-2026120*.sql.gz` + .sha256 + .counts.txt tiap hari 19:30 UTC),
  tetapi restore ke lingkungan bersih belum pernah dijalankan manual sebagai uji.
- **S2** CI frontend: `.github/workflows` belum punya job `npm ci && npm test && npm run build`.
- **S3** README badge masih "Tests-19 Passing" (nyata 183); empat dokumen deploy berstatus terhapus belum di-commit.
- **S4** kredensial demo di `UserSeeder` belum dibatasi ke local/testing.

## Deploy

- Build produksi (`vite build --mode production`, `VITE_API_URL=/api`), 14 aset, bundle utama 320 KB (gzip 105 KB).
- Backup frontend lama: `/root/frontend.bak-20261208-151358.tar.gz`; folder lama: `/var/www/bansos/frontend.lama-`.
- Aset live diverifikasi dari internet: `index-D_HHJPhR.js` 319.928 byte, `index-DCwWdEMe.css` 16.764 byte,
  chunk dashboard terpisah (Rt 49.552 / Admin 70.535 / Warga 40.304 byte), penanda build baru ada
  (`bh-ink-4`, `Halaman ini gagal dimuat`, `Koneksi terlalu lambat`), bundle lama `index-D3Ypzqp2` hilang.
- API sehat: `GET /api/kriteria` 401, `POST /api/login` 401 (kredensial salah), `/up` 200.
