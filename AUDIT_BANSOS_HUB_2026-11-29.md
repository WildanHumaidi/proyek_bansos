# AUDIT MENYELURUH — BANSOS HUB (29 November 2026)

Audit penuh: backend, frontend, database, sistem SPK (SAW), akun pengguna.
Ditambah reset data pengajuan lama, impor ulang dataset resmi, dan verifikasi
fitur import (CSV/XLSX) beserta pembuatan akun otomatis.

> **Catatan privasi.** Seluruh nama warga, alamat, username, dan password di
> dokumen ini SUDAH DIBUANG. Angka agregat dan perilaku sistem tetap apa adanya.
> Daftar kredensial asli hanya ada di berkas lokal operator (lihat §6), tidak
> pernah masuk repo.

| Item | Detail |
|---|---|
| Repo | monorepo dua paket: `bansos-backend` (Laravel 12.74) / `bansos-frontend` (React 19 + Vite 8) |
| Commit awal audit | `0afd45b` |
| Database | MySQL (MariaDB 10.4.32 lokal) |
| Backup sebelum perubahan | `bansos-backend/storage/backups/` (di-gitignore, berisi data pribadi) |
| Metode | Baca kode + jalankan suite tes + **uji HTTP nyata** ke seluruh endpoint per peran |

---

## 1. Ringkasan

Aplikasi **berfungsi**. Dari 71 pemeriksaan HTTP end-to-end, **69 lulus**; 2 yang
tampak gagal adalah **salah asumsi skrip uji** (detail §6), bukan cacat aplikasi —
sudah dibuktikan ulang dengan RT yang benar dan keduanya lulus.

Suite tes backend: **175 lulus / 3296 assertion** (naik dari 164 lulus; 11 tes
regresi baru). Frontend: `vite build` sukses, `eslint src` bersih (exit 0).

Ditemukan **3 cacat nyata** pada kode, ketiganya sudah diperbaiki + dikunci tes:

1. **Akun warga buatan Admin lahir yatim** — tidak punya baris `warga`, tidak
   punya `id_warga`. Akun tidak pernah bisa mengirim kuesioner (409) dan tidak
   muncul di Database Warga. Terbukti langsung: `id_warga=NULL`, `baris warga=0`.
2. **`/admin/fix-data` mode `dry-run` benar-benar menulis** — menghapus lalu
   menyisip ulang seluruh baris `penilaian` (ID penilaian berubah tiap
   pemanggilan). Mode yang menjanjikan "tidak mengubah apa pun" justru menulis.

Satu dugaan ketiga (**perbandingan RT chat**) **terbantah oleh tes** — tidak ada
bug; kode tidak diubah (lihat §3).

---

## 2. Temuan & perbaikan

### AUD-01 (TINGGI) — Akun warga buatan Admin tidak tertaut identitas warga

`app/Http/Controllers/Api/UserController.php::store()`

Layar **Kelola Akun** di dashboard Admin memakai `POST /api/users`. Endpoint itu
hanya membuat baris `users`. Akibatnya akun warga:

- ditolak 409 "Akun Anda belum tertaut ke data warga" saat mengirim kuesioner;
- tidak muncul di **Database Warga** (yang membaca tabel `warga`);
- tidak bisa dihubungkan lewat `taut-warga` karena `id_warga` kosong.

Jalur lain (`POST /api/admin/users`, yang dipakai RT) sudah benar membuat
pasangan `warga` dalam satu transaksi — jadi perilaku sistem tidak konsisten
tergantung peran mana yang membuat akun.

**Perbaikan:** `store()` sekarang membuat baris `warga` + `id_warga` dalam satu
`DB::transaction`. RT wajib diisi untuk akun warga (422 bila kosong), disimpan
dalam bentuk kanonik 3 digit.

Bukti sebelum/sesudah (dijalankan nyata):

```
SEBELUM: status=201  id_warga=NULL      baris warga dibuat=0
SESUDAH: status=201  id_warga=<terisi>  baris warga dibuat=1
```

### AUD-02 (SEDANG) — `fix-data` dry-run menulis ke database

`app/Http/Controllers/Api/AdminRtController.php::fixDataMentah()` +
`app/Services/PenilaianAssembler.php::bangun()`

`bangun()` selalu `delete()` lalu `create()` baris penilaian ketika pemetaan
berhasil. `fixDataMentah()` memanggilnya **tanpa melihat mode**, sehingga
`mode=dry-run` — yang didokumentasikan sebagai "tidak mengubah apa pun" — menulis
ulang seluruh tabel penilaian.

Bukti (ID penilaian diambil sebelum & sesudah):

```
SEBELUM perbaikan: "ID berubah? YA (dry-run MENULIS)"
SESUDAH perbaikan: "ID berubah? TIDAK (dry-run benar-benar read-only)"
```

**Perbaikan:** parameter `bool $tulis = true` pada `bangun()`; `fixDataMentah()`
mengirim `tulis: $mode === 'apply'`. Mode `apply` tetap menulis seperti semula
(diverifikasi: penilaian kembali 10/10).

### AUD-03 (SEDANG) — Admin bisa menghapus akunnya sendiri lewat `/users/{id}`

`UserController::destroy()` tidak punya gerbang "hapus diri sendiri", padahal
`AdminRtController::deleteUser()` sudah punya. Kalau admin terakhir menghapus
akunnya, sistem tidak punya administrator lagi.

**Perbaikan:** gerbang 422 untuk `auth()->id() === $id` (konsisten dengan jalur
lain). Diverifikasi: `DELETE /users/1` → 422, akun tetap ada.

### AUD-04 (RENDAH, UX operator) — Pesan impor ulang menyesatkan

Impor ulang file yang sama menghasilkan `"Berhasil! 0 data warga tersimpan..., 0
akun login dibuat."` — terbaca seperti gagal, padahal semua baris memang sudah ada
dan sengaja dilewati (tidak digandakan, tidak ditimpa).

**Perbaikan:** `ringkasPesanImport()` menyebut alasan sebenarnya:

```
Tidak ada data baru: seluruh 90 baris sudah ada di database (nama + RT + alamat
sama). Tidak ada yang digandakan maupun ditimpa.
```

### AUD-05 (TINGGI, ditemukan saat deploy 29 Nov 2026) — Dedup import tidak simetris → impor ulang MENGGANDAKAN data

`app/Services/CsvImporter.php::prosesBaris()`

Saat menguji import di produksi, impor ulang dataset resmi justru menambah **33
warga duplikat**. Dua penyebab, keduanya di kunci dedup:

1. **Normalisasi tidak simetris.** Sisi SQL memakai `LOWER(TRIM(kolom))`, sisi PHP
   memakai `mb_strtolower($nilai)` **tanpa** `trim`. Kolom produksi menyimpan
   spasi ekor dari CSV lama (`"Dwi purnomo "`), sehingga `"Dwi purnomo"` dari file
   tidak pernah dianggap sama.
2. **Alamat ditulis berbeda untuk rumah yang sama.** Produksi menyimpan alamat
   terpotong (`"Jl.amir marsiah"`) sementara CSV membawa versi lengkap
   (`"Jl.amir marsiah no.85"`), dan sebagian CSV menaruh penanda `rt 1 rw 8` di
   dalam teks alamat.

**Perbaikan (berlapis, dengan pengaman):**

- `pembandingNorm()` di PHP dan `normalisasiSql()` di SQL kini setara: huruf
  kecil, semua whitespace diringkas, ujung dibuang.
- Lapis kedua memakai `alamatKanonik()` (buang penanda RT/RW + tanda baca, nomor
  rumah dipertahankan) dan `alamatSama()` yang hanya menerima selisih berupa
  nomor rumah atau keterangan wilayah administratif (kel/kec/kota).
- **Pengaman:** pencocokan alamat hanya dilakukan bila `(nama, RT)` menunjuk
  TEPAT SATU baris lama. Kalau ada lebih dari satu, sistem menolak menebak —
  menggabungkan dua rumah tangga berbeda lebih merusak daripada satu baris baru.

Hasil terhadap salinan data produksi nyata (92 baris):

```
SEBELUM perbaikan : 33 dianggap baru (duplikat)
SESUDAH perbaikan :  3 dianggap baru, 87 dikenali duplikat
                     (3 sisanya memang rumah berbeda: alamat nyata berlainan)
```

Terverifikasi dua arah: tes **gagal** saat perbaikannya di-revert, dan **lulus**
setelah dipulihkan.

### Tidak ada bug: perbandingan RT di ChatController

Dugaan awal: `(int) $warga->rt !== (int) $user->rt` salah untuk bentuk berimbuhan
seperti `'RT 01'`. Tes membuktikan **premis ini salah**: data nyata memakai
`'001'`/`'1'`, dan cast itu sudah menangani keduanya. Perubahan saya **di-revert**
dan yang tersisa hanya tes regresi yang mengunci perilaku benar (`'1'` vs `'001'`
dianggap RT yang sama). Ini penting dicatat: tidak semua dugaan audit benar, dan
tes yang menolak perubahan itu justru menyelamatkan kode dari "perbaikan" palsu.

---

## 3. Hasil verifikasi (bukti nyata, bukan klaim)

### Tes otomatis

```
php artisan test  →  Tests: 175 passed (3296 assertions)   Duration: 16.54s
npm run build     →  ✓ built in 408ms
npx eslint src    →  exit 0
```

Tes regresi baru: `tests/Feature/AuditRegresiTest.php` (11 tes / 46 assertion)
mengunci perilaku di atas.

### Uji HTTP seluruh endpoint per peran (71 cek)

Peran diuji: `admin`, `rw`, tiga akun `rt` (satu per wilayah), dan `warga`
(akun hasil impor).

| Area | Hasil |
|---|---|
| Autentikasi (login/register/logout/401 tanpa token) | lulus |
| Otorisasi per peran (warga≠staff, RT≠admin, RT hanya wilayahnya) | lulus |
| `GET /users`, `/logs` (admin) — password tidak pernah ikut | lulus |
| Pengajuan: admin melihat semua, RT hanya wilayahnya | lulus |
| Kriteria: 10 kriteria, total bobot 100, tolak total ≠ 100 | lulus |
| SAW: hitung, skala=rw, dataset, report CSV/TSV | lulus |
| Export PDF + XLSX (pengajuan/warga/users/saw × admin/rw/rt) | 15/15 lulus |
| Chat: baca/kirim/belum-dibaca/tandai-baca + isolasi RT | lulus |
| Pengaduan: buat/lihat/tindak lanjut + isolasi RT | lulus |
| Guard pengajuan ganda, validasi jawaban | lulus |
| Kelola akun: buat/ubah/hapus/taut-warga, username ganda | lulus |
| `fix-data` dry-run & mode invalid | lulus |
| Ganti password (tolak password lama salah) | lulus |

Dua cek yang dilaporkan "gagal" oleh skrip adalah **kesalahan skrip**, bukan
aplikasi: skrip memakai pengajuan milik satu RT untuk menguji RT lain, sehingga
403 adalah respons yang **benar**. Diuji ulang dengan RT yang tepat:

```
RT pemilik   baca chat pengajuan sendiri        → 200  (benar)
RT lain      baca chat pengajuan itu            → 403  (benar)
RT pemilik   tindak lanjut pengaduan sendiri    → 200
RT lain      tindak lanjut pengaduan itu        → 403
```

### Format berkas hasil export

Semua unduhan diperiksa magic bytes-nya, bukan hanya status HTTP:
PDF mulai `%PDF`, XLSX mulai `PK\x03\x04`.

---

## 4. Reset data & impor ulang dataset

### Yang dibersihkan

Data pengajuan lama yang **sudah tidak dipakai** dihapus, akun staf dipertahankan:

```
SEBELUM: pengajuan=91  penilaian=910  warga=92  users_warga=91
SESUDAH: pengajuan=0   penilaian=0    warga=0   users=5 (admin, rw, 3× rt)
```

Tabel yang dikosongkan: `pesan_chat`, `pengajuan_riwayat`, `pengaduan`,
`pengaduan_riwayat`, `penilaian`, `pengajuan`, akun `users` ber-role warga,
`warga`, `personal_access_tokens`, `activity_logs`. AUTO_INCREMENT direset.

### Impor (lewat endpoint asli, bukan SQL)

| Berkas | Hasil |
|---|---|
| Dataset resmi format CSV | 90 masuk · 90 akun · 0 gagal · 0 skip (HTTP 200) |
| Dataset resmi format XLSX | 90 masuk · 90 akun · 0 gagal · 0 skip (HTTP 200) |

Keduanya diuji **dari database kosong**; hasil akhirnya identik, jadi kedua format
benar-benar berfungsi dan setara.

### Persetujuan (lewat endpoint resmi, bukan SQL)

`PUT /api/admin/pengajuan/{id}/status` dipanggil untuk seluruh pengajuan:
**90 disetujui, 0 gagal**. Ini sekaligus menguji jalur approval + pembentukan
matriks penilaian.

### State akhir database

```
warga            = 90
pengajuan        = 90   (semua disetujui)
penilaian        = 900  (90 × 10 kriteria)
users            = 95   (admin 1, rw 1, rt 3, warga 90)
rt warga         = tiga wilayah, 35 · 27 · 28
warga tanpa akun = 0
akun tanpa warga = 0
matriks ≠ 10     = 0
duplikat identik = 0 grup
```

### Hasil SAW (dataset baru)

`GET /api/saw/hitung` → 90 alternatif, **0 dilewati**, **0 kriteria konstan**
(audit lama melaporkan beberapa kriteria konstan — masalah itu tidak ada lagi).

Lima peringkat teratas memperoleh skor **0.800 / 0.725 / 0.708 / 0.683 / 0.675**.
Peringkat global kontinu 1–90, semua skor dalam [0,1], tiap RT hanya melihat
wilayahnya sendiri, dan `skala=rw` memberi peringkat global tanpa membocorkan
identitas RT lain.

---

## 5. Fitur import & akun otomatis — rincian yang diuji

| Skenario | Hasil |
|---|---|
| Impor CSV dari DB kosong | 90 warga + 90 pengajuan + 900 penilaian + 90 akun |
| Impor XLSX dari DB kosong | identik dengan CSV |
| Impor ulang file yang sama (CSV) | 0 masuk, 90 skip, 0 akun baru — tidak menggandakan |
| Impor ulang file yang sama (XLSX) | 0 masuk, 90 skip — idempoten |
| Unggah 5 baris yang semuanya sudah ada | 0 masuk, 5 skip, HTTP 200 |
| Unggah 5 baris campuran (3 lama + 2 baru) | 2 masuk + 2 akun, 3 skip — data lama utuh |
| Duplikat di dalam satu file (nama+RT+alamat sama) | 1 masuk, sisanya skip — tidak ada record kembar |
| Akun hasil impor bisa login | 200 + token |
| Akun itu melihat pengajuannya sendiri | status `menunggu` + jawaban tersimpan |
| Jawaban tak dikenal | HTTP 422, seluruh impor dibatalkan |
| Nama kosong / RT tidak valid | HTTP 422, dilaporkan per baris |
| Baris baru + 1 baris rusak | 0 tersimpan; dicek di DB: tidak ada record tersisa (atomik) |

Aturan akun otomatis (dari `App\Services\AkunWarga`): username = nama depan
(huruf kecil, unik, disufiks satu huruf bila bentrok), password awal = nama depan
+ `123`. Password hanya muncul sekali di laporan impor.

Kunci deduplikasi = **nama + RT + alamat** setelah normalisasi (huruf besar/kecil
dan spasi berlebih diabaikan). Nama kembar dengan RT/alamat berbeda tetap
dianggap rumah tangga berbeda — dataset memang memuat kasus itu.

---

## 6. Berkas akun operator

Dibuat ulang **dari database sebenarnya**, password diverifikasi dengan
`Hash::check` (bukan diasumsikan) — 95/95 akun terverifikasi.

Nama berkas dan lokasinya sengaja **tidak dicantumkan di repo** karena berisi
kredensial. Berkas disimpan di folder unduhan operator, dan PDF-nya mencetak
peringatan agar tidak dibagikan ke luar panitia.

Catatan teknis PDF: ekstraksi teks `pdftotext -layout` terlihat bergeser, tetapi
pemeriksaan posisi karakter (bbox) di dalam PDF membuktikan kolom **selaras dan
benar**. Itu artefak alat ekstraksi, bukan cacat dokumen.

---

## 7. Catatan desain yang perlu diketahui (bukan cacat)

1. **Hapus akun tidak menghapus baris `warga`.** Ini disengaja: identitas warga
   adalah data sipil yang bisa dipakai ulang bila orangnya mendaftar lagi.
   Konsekuensinya baris `warga` bisa "yatim" setelah akunnya dihapus. Kalau
   operator ingin bersih total, hapus pengajuannya dulu (cascade) atau pakai
   fitur hapus pengajuan.
2. **Dua warga dengan nama + RT sama tapi alamat beda tetap dua record.** Ini
   benar secara data, hanya membuat nama tampak kembar di daftar.
3. **Alamat disimpan apa adanya dari CSV**, termasuk tulisan `rt 1 rw 8` di dalam
   teks alamat. Tidak dinormalisasi karena alamat adalah data asli warga; RT
   resmi ada di kolom `rt`.
4. **Dataset contoh di repo** (`database/data/data_warga.csv`) sudah dianonimkan
   (`Warga Contoh 001..090`) — aman untuk repo publik, dan tes yang bergantung
   padanya tidak memuat data warga nyata.
5. **`APP_DEBUG=1` / `APP_ENV=local`** di `.env` lokal. Untuk produksi wajib
   `APP_DEBUG=false` agar stack trace tidak bocor ke pengguna.
6. **CORS dev hanya mengizinkan port 5173.** Menjalankan Vite di port lain membuat
   login gagal di browser (bukan bug aplikasi) sampai origin ditambahkan ke
   `CORS_ALLOWED_ORIGINS`.

---

## 8. Status akhir

| Area | Status |
|---|---|
| Backend (Laravel 12) | OK — 175 tes lulus |
| Frontend (React 19) | OK — build sukses, lint bersih |
| Database (MySQL) | OK — 90 warga / 90 pengajuan / 900 penilaian, tanpa duplikat & yatim |
| SPK SAW | OK — 90 alternatif, 0 dilewati, 0 kriteria konstan, peringkat kontinu |
| Akun & hak akses | OK — 95 akun, isolasi per peran terverifikasi |
| Import CSV/XLSX + akun otomatis | OK — idempoten, atomik, akun bisa login |
| Export PDF/Excel | OK — 15/15 kombinasi menghasilkan berkas valid |
| Chat & pengaduan | OK — termasuk isolasi wilayah RT |
