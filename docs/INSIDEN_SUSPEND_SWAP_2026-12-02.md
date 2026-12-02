# Insiden: VPS disuspend provider (swap 2G > RAM 1G)

Terverifikasi 2026-12-02 dengan probe dari luar. VPS `bansos-17206` ditangguhkan
oleh vpsindonesia.co.id; data tidak dihapus.

## Gejala (cara mengenali jenis suspend ini)

```
ssh -p 20209 root@31.59.119.233
  -> Connection timed out                      (port 20209 tertutup total)

ping 31.59.119.233                             -> normal, ~34 ms

curl https://bansoshub.duckdns.org/up
  -> (35) schannel: failed to receive handshake (TLS mati)

curl http://bansoshub.duckdns.org/up
  -> 404
```

Pelajaran penting: **ping dan port 80/443 tetap "hidup" saat suspend**, karena
yang menjawab adalah edge provider — bukan VPS. Jangan simpulkan "server masih
jalan" dari ping; satu-satunya bukti server jalan adalah SSH masuk.

## Penyebab

`/swapfile` 2.0 GB (terpakai 105 MB) sementara RAM paket 1024 MB. ToS provider:
ukuran swap maksimal sama dengan RAM paket. Sumbernya
`bansos-backend/deploy/provision-vps.sh` yang dulu hardcode `fallocate -l 2G`.

## Prosedur pemulihan

Kuota aktivasi ulang: 1x/hari, 3x/3 hari. Perbaikan harus selesai dalam
**30 menit** setelah tombol ditekan, kalau tidak server disuspend lagi otomatis.

1. Siapkan skrip lebih dulu — jangan klik tombol lalu baru menulis perintah:
   `bansos-backend/deploy/fix-swap-1024.sh` (sudah `bash -n` bersih).
2. Panel: https://member.vpsindonesia.co.id/layanan/1004 → **Aktifkan Kembali**.
3. Langsung eksekusi, tanpa menunggu:

   ```
   ssh -p 20209 -i ~/.ssh/bansos_vps root@31.59.119.233 'bash -s' \
     < bansos-backend/deploy/fix-swap-1024.sh
   ```

   Skrip memverifikasi sendiri: `SwapTotal` <= 1048576 KB dan tepat satu area
   swap aktif, lalu mencetak status nginx/php8.3-fpm/mysql. Kalau swapoff gagal
   (RAM penuh) skrip berhenti tanpa mengubah apa pun — kurangi beban dulu dan
   jalankan ulang di jatah aktivasi berikutnya.
4. Domain: **cek dulu sebelum mendaftarkan ulang.** Pada insiden 2026-12-02
   domain pulih sendiri begitu server hidup (`:80` → 301, `https://…/up` → 200);
   entri panel hanya hilang selama masa suspend. Kalau setelah server aktif
   `:80` masih membalas HTML "Domain belum terhubung ke VPS", baru daftarkan
   ulang `bansoshub.duckdns.org` (dan `bansoshub.kozow.com`) di detail VPS →
   Domain. A record DuckDNS tidak perlu diubah.

Catatan hasil insiden: aktivasi ulang me-reboot VPS (`uptime` 0 min), MySQL
butuh beberapa detik `activating` sebelum `active` — jangan panik, cek ulang.
5. Verifikasi dari luar laptop, bukan dari server:
   `curl -sS https://bansoshub.duckdns.org/up` → 200 dan
   `openssl s_client -connect 31.59.119.233:443 -servername bansoshub.duckdns.org`
   menampilkan subject CN domain.

## Kalau server disusupi, bukan salah konfigurasi

Peringatan provider menyebut kemungkinan compromise. Cek setelah masuk:
`last`, `ss -tunap`, `ps aux --sort=-%mem`, `grep -r "curl\|wget" /etc/cron*`
dan `/root/.ssh/authorized_keys` (harus hanya `bansos-deploy-hermes`).
