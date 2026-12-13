# Sinkronisasi data Excel -> database production

Script satu-kali untuk menyamakan isi database BansosHub dengan file kuesioner
SPK (`SPK_SAW_RW08_Meruyung.xlsx`). Bukan bagian dari aplikasi — tidak dipanggil
oleh route atau cron apa pun.

## Kenapa ada

Data `pengajuan.jawaban_mentah` di production pernah berisi **label
sub-kriteria**, bukan jawaban kuesioner asli:

```
q3: "Tidak Sekolah / Tidak Tamat SD"   <- ini label sub-kriteria, bukan jawaban
```

Akibatnya penilaian tidak bisa direkonstruksi dari data yang tersimpan, dan
endpoint `POST /api/admin/fix-data` (yang membaca kolom itu) hanya menghasilkan
angka yang sama-sama salah sambil melapor "sukses". Gejalanya: 90 dari 92 warga
mendapat nilai terendah `2.5` di C3, C5, dan C6 sehingga peringkat SAW tidak
mencerminkan data asli.

Perbaikan yang benar: **rekonstruksi dari file Excel**, bukan dari kolom itu.

## Urutan pemakaian

Semua script default **dry-run**. Menulis hanya dengan `--apply`.

```bash
ssh -p 20209 -i ~/.ssh/bansos_vps root@<ip>
mkdir -p /root/sinkron && chmod 700 /root/sinkron
cd /var/www/bansos/bansos-backend

# 0. BACKUP dulu — jangan lewati
/usr/local/bin/bansos-db-backup.sh

# 1. Siapkan data sumber (JANGAN commit — berisi nama warga asli)
#    import_rows.json: [{"nama","alamat","rt","jawaban":[q1..q10]}, ...]
#    Bentuk jawaban harus teks kuesioner asli ("SMA / SMK / S1"), bukan label DB.
scp import_rows.json root@<ip>:/root/sinkron/

# 2. Tulis ulang jawaban + bangun ulang penilaian
php /root/sinkron/sinkron_excel.php              # lihat rencana
php /root/sinkron/sinkron_excel.php --apply      # eksekusi

# 3. Hapus warga yang tidak ada di Excel (kalau memang ada)
#    Isi /root/sinkron/hapus-target.json: [{"id":1,"nama":"..."}, ...]
php /root/sinkron/hapus_warga_ekstra.php
php /root/sinkron/hapus_warga_ekstra.php --apply

# 4. Samakan ejaan nama yang berbeda (opsional, jangan hapus rumahnya)
php /root/sinkron/samakan_nama_warga.php --id=12 --nama-baru="Nama Lengkap" --nama-lama="Ejaan Lama"
php /root/sinkron/samakan_nama_warga.php --id=12 --nama-baru="Nama Lengkap" --apply
```

## Verifikasi (jangan lewati)

Jumlah saja tidak membuktikan apa pun — 90 warga bisa saja semuanya mendapat
nilai identik. Yang membuktikan:

```bash
# distribusi nilai per kriteria harus BERAGAM, bukan menumpuk di satu nilai
php -r '... SELECT s.id_kriteria, s.nilai, COUNT(*) GROUP BY ...'

# checksum: jumlah seluruh skor SAW dari API live harus sama persis dengan
# jumlah kolom "Skor Akhir V_i" di file Excel
curl -s "https://<domain>/api/saw/hitung" -H "Authorization: Bearer <token>"
```

Kalau `sum(skor)` live berbeda dari Excel, selisihnya harus bisa dijelaskan
(mis. ada warga di DB yang memang tidak ada di Excel). Selisih yang tidak bisa
dijelaskan = sinkronisasi belum benar.

## Pitfalls

- **`importCsv` TIDAK bisa menimpa.** Baris dengan nama+RT+alamat sama akan
  di-`skip`, jadi impor ulang file yang sama tidak memperbaiki apa pun. Karena
  itu jalurnya menulis langsung ke `jawaban_mentah` + bangun ulang penilaian.
- **Backup sebelum `--apply`, selalu.** Mode apply juga menulis backup JSON di
  `/root/sinkron/`, tapi dump MySQL penuh tetap wajib sebagai jaring terakhir.
- **Jangan hapus warga yang cuma beda ejaan nama.** Kalau seluruh 10 jawabannya
  identik dengan satu baris Excel dan skornya sama, itu rumah yang sama — pakai
  `samakan_nama_warga.php`, bukan `hapus_warga_ekstra.php`.
- **File data jangan masuk git.** Repo ini publik. `import_rows.json` dan
  `hapus-target.json` berisi nama warga asli; simpan hanya di server.