# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Empat peran dengan kebutuhan berbeda, semuanya di lingkungan RW 08, Meruyung, Depok:

- **Warga** — warga biasa yang mengajukan bansos. Sering memakai HP kelas menengah-bawah di jaringan seluler, sebagian lanjut usia atau kurang terbiasa dengan formulir digital. Pekerjaannya: mendaftar, mengisi kuesioner 10 kriteria, memantau status, dan bertanya ke Ketua RT.
- **Ketua RT** — memverifikasi berkas, mengisi kuesioner atas nama warga lansia, dan berkomunikasi dengan warganya.
- **Ketua/Sekretaris RW** — menjalankan perhitungan SAW lintas RT dan mengeluarkan rekomendasi resmi.
- **Admin** — mengelola akun, kriteria & bobot, impor data massal, dan audit log.

## Product Purpose

Menggantikan penentuan penerima bantuan sosial yang tadinya musyawarah longgar dengan perankingan terukur memakai metode Simple Additive Weighting atas sepuluh kriteria berbobot yang sama untuk semua warga. Tujuannya: keputusan yang bisa dipertanggungjawabkan, dan warga bisa melihat status pengajuannya sendiri tanpa harus datang ke rumah Ketua RT.

## Positioning

Satu-satunya jalur pengajuan bansos tingkat RT/RW yang menghitung peringkat dengan SAW di server, menampilkan bobot dan nilai tiap kriteria kepada warga, dan menyimpan jejak audit setiap persetujuan — sehingga hasilnya bisa diperiksa ulang, bukan sekadar diumumkan.

## Operating Context

- Pengajuan terjadi musiman, sering menjelang periode bantuan; beberapa warga mengajukan pada hari yang sama.
- Warga mengisi formulir dari HP, kadang sambil dibantu tetangga atau Ketua RT.
- Ketua RT bekerja dari laptop kantor RT, tapi juga membuka aplikasi dari HP saat berkunjung ke rumah warga.
- Rekomendasi akhir dicetak sebagai dokumen resmi bertingkat RW, dengan kop dan tanda tangan.
- Lingkungan studi kasus: RW 08 Kelurahan Meruyung, Kota Depok.

## Capabilities and Constraints

Sudah ada dan harus tetap jalan:

- Registrasi mandiri warga, login berbasis peran (Sanctum), dan scoping wilayah di level query (RT hanya melihat RT-nya, RW melihat se-RW).
- Kuesioner 10 kriteria dengan validasi kamus jawaban di server; Ketua RT bisa mengisi atas nama warga.
- Perhitungan SAW di server (bobot kriteria benefit/cost, normalisasi, skor 6 desimal).
- Chat dua arah warga ↔ RT/Admin yang diverifikasi lewat `id_warga`.
- Impor massal CSV/XLSX, ekspor PDF/Excel, dan activity log.
- Tema terang dikunci (bukan pilihan pengguna) karena sebagian HP memaksa mode gelap dan membuat tabel tak terbaca.

Batasan teknis:

- Frontend React 19 + Vite, backend Laravel 12; API dipanggil lewat `/api` relatif.
- Produksi berjalan di VPS RAM 1 GB dengan edge proxy provider; semua klien datang dari satu IP.
- Frontend harus tetap ringan: pengguna utama di jaringan seluler.

## Brand Commitments

- Nama **BansosHub**, dengan subjudul "Sistem Terpadu", tidak berubah.
- **Logo dan palet warna tidak boleh berubah** pada redesign ini. Palet acuan: navy `#0b1220`, biru aksen `#0b3fa8`, kanvas `#f4f7fc`.
- Suara bahasa: Indonesia sehari-hari, menyapa warga sebagai "Anda", tanpa jargon birokrasi. Istilah teknis (SAW, kriteria, bobot) hanya muncul di tempat yang memang perlu.

## Evidence on Hand

- Landing page lama dengan ilustrasi vektor kampung (masjid, menara, tiang listrik, bukit) di `bansos-frontend/src/landing/`.
- Statistik nyata dari sistem: jumlah warga terdaftar, jumlah pengajuan per status, jumlah RT. Angka ini berasal dari API, bukan karangan.
- Tidak ada testimoni pelanggan, studi kasus, atau angka benchmark. **Jangan mengarang** kutipan warga, jumlah penerima, atau persentase keberhasilan.

## Product Principles

1. **Bisa diperiksa, bukan dipercaya.** Setiap angka yang ditampilkan harus bisa ditelusuri ke kriteria dan bobotnya.
2. **Warga yang paling tidak nyaman dengan teknologi adalah patokan.** Kalau layar ini bisa dipakai mereka, ia bisa dipakai semua orang.
3. **Satu jalur, tanpa jalan pintas.** Tidak ada tombol yang menyiratkan hasil sebelum perhitungan selesai.
4. **Bahasa manusia, bukan bahasa sistem.** "Menunggu diperiksa Ketua RT", bukan "status: pending".

## Accessibility & Inclusion

- Target WCAG 2.2 AA: kontras teks ≥ 4.5:1, batas kontrol ≥ 3:1, fokus keyboard terlihat.
- Pengguna lanjut usia: ukuran teks dasar tidak lebih kecil dari 15 px, target sentuh ≥ 44 px.
- Hormati `prefers-reduced-motion`: animasi hias tidak dijalankan bila diminta berhenti.
