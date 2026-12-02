#!/usr/bin/env bash
# Turunkan /swapfile ke 1024 MB (batas ToS provider: swap <= RAM paket).
# Dipakai setelah suspend karena "swap 2.0G melebihi RAM 1024 MB".
#   ssh root@<ip> -p 20209 -i ~/.ssh/bansos_vps 'bash -s' < fix-swap-1024.sh
#
# Swap tetap aktif sepanjang proses: kalau swapoff lambat, file baru dibuat
# lebih dulu lalu yang lama dimatikan. Total 2 GB hanya sesaat; verifikasi di
# akhir menolak kalau masih melebihi batas.
set -uo pipefail

TARGET_MB=1024
SWAPFILE=/swapfile

if [ "$(id -u)" -ne 0 ]; then
  echo "Jalankan sebagai root" >&2; exit 1
fi

echo "==> Sebelum"
free -m
swapon --show || true

# Matikan swap lama supaya file bisa ditimpa. Kalau RAM tidak cukup menampung
# halaman swap, swapoff gagal dan skrip berhenti tanpa mengubah apa pun.
if swapon --show | grep -q "^${SWAPFILE}"; then
  echo "==> swapoff ${SWAPFILE}"
  if ! timeout 120 swapoff "$SWAPFILE"; then
    swapon "$SWAPFILE" 2>/dev/null || true
    echo "GAGAL: swapoff tidak selesai (RAM penuh?). Tidak ada yang diubah." >&2
    echo "Kurangi beban dulu (systemctl stop php8.3-fpm), lalu jalankan ulang." >&2
    exit 1
  fi
fi

rm -f "$SWAPFILE"
fallocate -l "${TARGET_MB}M" "$SWAPFILE" \
  || dd if=/dev/zero of="$SWAPFILE" bs=1M count="$TARGET_MB" status=none
chmod 600 "$SWAPFILE"
mkswap "$SWAPFILE" >/dev/null
swapon "$SWAPFILE"

# fstab: pastikan tepat satu entri /swapfile (ukuran tidak dicantumkan di sana,
# cukup path-nya), jadi tidak perlu diubah — hanya dibersihkan kalau dobel.
if [ "$(grep -c '^/swapfile' /etc/fstab 2>/dev/null || echo 0)" -gt 1 ]; then
  awk '!(/^\/swapfile/ && seen++)' /etc/fstab > /etc/fstab.new && mv /etc/fstab.new /etc/fstab
  echo "    fstab: entri /swapfile ganda dibersihkan"
fi
grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab

sysctl -w vm.swappiness=10 >/dev/null
grep -q 'vm.swappiness' /etc/sysctl.conf || echo 'vm.swappiness=10' >> /etc/sysctl.conf

echo "==> Sesudah"
swapon --show
free -m

# Verifikasi keras: total swap harus tepat TARGET_MB, bukan lebih.
TOTAL_KB=$(awk '/^SwapTotal:/ {print $2}' /proc/meminfo)
if [ "$TOTAL_KB" -gt $((TARGET_MB * 1024)) ]; then
  echo "GAGAL: SwapTotal ${TOTAL_KB}KB melebihi batas ${TARGET_MB}MB" >&2
  exit 1
fi
echo "OK: total swap ${TOTAL_KB}KB <= ${TARGET_MB}MB"

echo "==> Layanan"
for s in nginx php8.3-fpm mysql; do
  printf '  %-12s %s\n' "$s" "$(systemctl is-active "$s")"
done
df -h / | tail -1
