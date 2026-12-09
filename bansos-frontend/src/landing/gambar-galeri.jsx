/* ─── Ilustrasi galeri ──────────────────────────────────────────────────────
   Lima adegan lebar (3:2) untuk galeri, disusun mengikuti alur yang BENAR-BENAR
   ada di sistem ini — bukan pemandangan kampung:

     1. Daftar lalu isi kuesioner dari HP (10 kriteria)
     2. Verifikasi RT: menunggu / disetujui / ditolak
     3. Hitung SAW: matriks nilai dinormalisasi, lalu skor V
     4. Keputusan: peringkat & penerima
     5. Setelah disetujui: status di akun, diskusi dengan RT, pengaduan

   Gaya: bentuk datar, tanpa garis luar, palet sama dengan ilustrasi hero
   (#5b7b9c, #4a6d8f, #b9cfe3, #9dbcd8, #e3eefb) + aksen biru #0b3fa8, serta
   hijau #15803d dan merah #b91c1c yang sudah dipakai dashboard.

   Semua aria-hidden — keterangan di bawah bingkai sudah menjelaskan isinya.
   ─────────────────────────────────────────────────────────────────────────── */

const LANGIT = { start: '#e3eefb', end: '#cfe0f7' };

function Defs({ id }) {
  return (
    <>
      <linearGradient id={`${id}-langit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={LANGIT.start} />
        <stop offset="100%" stopColor={LANGIT.end} />
      </linearGradient>
    </>
  );
}

/* ── 1. Daftar & isi kuesioner: HP dengan sepuluh pertanyaan ── */
function DaftarIsi() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <Defs id="gm1" />
        <clipPath id="gm1-layar">
          <rect x="252" y="52" width="176" height="300" rx="18" />
        </clipPath>
      </defs>
      <rect width="600" height="400" fill="url(#gm1-langit)" />

      {/* Meja: HP diletakkan, bukan mengambang. */}
      <rect y="330" width="600" height="70" fill="#b9cfe3" />
      <rect y="330" width="600" height="5" fill="#9dbcd8" />
      <ellipse cx="340" cy="342" rx="150" ry="12" fill="#9dbcd8" opacity="0.5" />

      {/* Badan HP */}
      <rect x="240" y="38" width="200" height="328" rx="26" fill="#33415a" />
      <rect x="252" y="52" width="176" height="300" rx="18" fill="#ffffff" />

      <g clipPath="url(#gm1-layar)">
        {/* Kepala formulir */}
        <rect x="252" y="52" width="176" height="52" fill="#0b3fa8" />
        <circle cx="278" cy="78" r="12" fill="#ffffff" opacity="0.9" />
        <rect x="300" y="66" width="96" height="8" rx="4" fill="#ffffff" opacity="0.9" />
        <rect x="300" y="82" width="62" height="6" rx="3" fill="#ffffff" opacity="0.5" />

        {/* Sepuluh pertanyaan: sepuluh kartu kecil, dua kolom lima baris. */}
        {Array.from({ length: 10 }).map((_, i) => {
          const kol = i % 2;
          const bar = Math.floor(i / 2);
          return (
            <g key={i} transform={`translate(${266 + kol * 78} ${120 + bar * 42})`}>
              <rect width="68" height="30" rx="7" fill={i === 2 ? '#0b3fa8' : '#eef4fc'} />
              <rect x="8" y="8" width="34" height="5" rx="2.5" fill={i === 2 ? '#ffffff' : '#9dbcd8'} />
              <rect x="8" y="18" width="22" height="4" rx="2" fill={i === 2 ? '#ffffff' : '#c9dcf0'} />
            </g>
          );
        })}

        {/* Tombol kirim */}
        <rect x="266" y="330" width="148" height="26" rx="13" fill="#0b3fa8" />
      </g>

      {/* Tangan memegang HP dari kanan: telapak menempel di sisi kanan badan
          HP dan empu jari membungkus tepinya, dengan lengan yang keluar frame.
          Tanpa kontak ini, "tangan" hanya terbaca sebagai gumpalan di sudut. */}
      <g>
        {/* Lengan */}
        <path d="M600 300 q-56 -6 -86 26 q-12 14 -6 30 l92 18 Z" fill="#4a6d8f" />
        {/* Telapak: menempel di x=440, persis tepi kanan HP. */}
        <path d="M470 286 q-26 2 -30 26 q-4 26 20 34 l26 8 q16 4 20 -12 l6 -40 q2 -18 -14 -18 Z" fill="#e8c9a8" />
        {/* Empu jari di depan badan HP */}
        <rect x="424" y="292" width="46" height="17" rx="8.5" fill="#e8c9a8" />
        <rect x="424" y="314" width="40" height="15" rx="7.5" fill="#dfbd9d" />
        {/* Garis lipatan telapak */}
        <path d="M456 300 q10 -2 14 6" fill="none" stroke="#cbb094" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Centang: kuesioner terkirim */}
      <g>
        <circle cx="508" cy="88" r="28" fill="#ffffff" />
        <circle cx="508" cy="88" r="28" fill="none" stroke="#15803d" strokeWidth="3" opacity="0.45" />
        <path
          d="M495 88 l9 9 l18 -20"
          fill="none"
          stroke="#15803d"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/* ── 2. Verifikasi RT: layar daftar pengajuan dengan tiga status ── */
function Verifikasi() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <Defs id="gm2" />
        <clipPath id="gm2-layar">
          <rect x="86" y="46" width="428" height="308" rx="10" />
        </clipPath>
      </defs>
      <rect width="600" height="400" fill="url(#gm2-langit)" />

      {/* Laptop di atas meja */}
      <rect x="96" y="30" width="408" height="322" rx="16" fill="#33415a" />
      <rect x="86" y="46" width="428" height="308" rx="10" fill="#ffffff" />
      <rect x="40" y="352" width="520" height="14" rx="7" fill="#4a6d8f" />
      <rect x="40" y="366" width="520" height="34" fill="#e3eefb" />

      <g clipPath="url(#gm2-layar)">
        {/* Bilah atas layar */}
        <rect x="86" y="46" width="428" height="40" fill="#0b3fa8" />
        <rect x="104" y="60" width="120" height="8" rx="4" fill="#ffffff" opacity="0.85" />
        <circle cx="482" cy="66" r="10" fill="#ffffff" opacity="0.35" />

        {/* Empat baris pengajuan, tiap baris membawa satu status. */}
        {[
          { y: 108, status: 'menunggu', nama: 150 },
          { y: 168, status: 'disetujui', nama: 120 },
          { y: 228, status: 'ditolak', nama: 138 },
          { y: 288, status: 'menunggu', nama: 108 },
        ].map((b) => (
          <g key={b.y}>
            <rect x="104" y={b.y} width="392" height="46" rx="8" fill="#f7fafd" />
            <rect
              x="104"
              y={b.y}
              width="6"
              height="46"
              rx="3"
              fill={b.status === 'disetujui' ? '#15803d' : b.status === 'ditolak' ? '#b91c1c' : '#c9a227'}
            />
            <circle cx="132" cy={b.y + 23} r="13" fill="#c9dcf0" />
            <rect x="156" y={b.y + 13} width={b.nama} height="7" rx="3.5" fill="#5b7b9c" />
            <rect x="156" y={b.y + 26} width="80" height="5" rx="2.5" fill="#c9dcf0" />
            {/* Label status */}
            <rect
              x="368"
              y={b.y + 13}
              width="108"
              height="20"
              rx="10"
              fill={b.status === 'disetujui' ? '#dcfce7' : b.status === 'ditolak' ? '#fee2e2' : '#fef3c7'}
            />
            <rect
              x="382"
              y={b.y + 20}
              width="80"
              height="6"
              rx="3"
              fill={b.status === 'disetujui' ? '#15803d' : b.status === 'ditolak' ? '#b91c1c' : '#a16207'}
            />
          </g>
        ))}
      </g>

      {/* Lembar yang sudah diperiksa, sedikit keluar dari layar */}
      <g transform="rotate(-8 520 300)">
        <rect x="474" y="268" width="86" height="60" rx="6" fill="#ffffff" />
        <rect x="486" y="282" width="50" height="7" rx="3.5" fill="#5b7b9c" />
        <rect x="486" y="296" width="60" height="5" rx="2.5" fill="#c9dcf0" />
        <circle cx="536" cy="312" r="10" fill="none" stroke="#15803d" strokeWidth="3" opacity="0.7" />
      </g>

      {/* Tangan RT menyentuh baris pertama */}
      <path d="M0 306 q38 -22 78 4 l16 44 q-46 22 -94 12 Z" fill="#4a6d8f" />
      <path d="M70 324 q34 -10 56 8 q10 8 2 18 q-10 12 -30 6 l-26 -10 Z" fill="#e8c9a8" />
    </svg>
  );
}

/* ── 3. Hitung SAW: matriks nilai dinormalisasi per kolom kriteria ── */
function HitungSaw() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <Defs id="gm3" />
        <clipPath id="gm3-layar">
          <rect x="60" y="52" width="480" height="292" rx="10" />
        </clipPath>
      </defs>
      <rect width="600" height="400" fill="url(#gm3-langit)" />

      {/* Monitor */}
      <rect x="50" y="44" width="500" height="308" rx="14" fill="#33415a" />
      <rect x="60" y="52" width="480" height="292" rx="10" fill="#ffffff" />
      <rect x="270" y="352" width="60" height="26" fill="#4a6d8f" />
      <rect x="212" y="378" width="176" height="10" rx="5" fill="#4a6d8f" />

      <g clipPath="url(#gm3-layar)">
        {/* Bilah atas */}
        <rect x="60" y="52" width="480" height="34" fill="#0b3fa8" />
        <rect x="76" y="64" width="132" height="8" rx="4" fill="#ffffff" opacity="0.85" />
        <rect x="436" y="62" width="88" height="14" rx="7" fill="#ffffff" opacity="0.35" />

        {/* Kepala tabel: kolom kriteria, lalu satu kolom nilai V. */}
        <rect x="76" y="102" width="448" height="26" fill="#e3eefb" />
        {[88, 216, 300, 384, 452].map((x) => (
          <rect key={x} x={x} y="112" width="56" height="6" rx="3" fill="#5b7b9c" />
        ))}

        {/* Baris matriks. Sel normalisasi terisi bertahap kiri-ke-kanan, kolom
            nilai di kanan menyala belakangan — urutan hitung yang sama dengan
            SawCalculator (normalisasi dulu, skor kemudian). */}
        {[0, 1, 2, 3, 4].map((baris) => {
          const y = 136 + baris * 34;
          return (
            <g key={baris}>
              <rect x="76" y={y} width="448" height="30" fill={baris % 2 === 0 ? '#ffffff' : '#f7fafd'} />
              <circle cx="100" cy={y + 15} r="9" fill="#c9dcf0" />
              <rect x="120" y={y + 11} width="84" height="7" rx="3.5" fill="#9dbcd8" />
              {[216, 300, 384].map((x, j) => (
                <rect
                  key={x}
                  x={x}
                  y={y + 10}
                  width="44"
                  height="9"
                  rx="4.5"
                  fill={j <= baris ? '#0b3fa8' : '#dce9f6'}
                />
              ))}
              <rect
                x="452"
                y={y + 10}
                width="56"
                height="9"
                rx="4.5"
                fill={baris <= 2 ? '#15803d' : '#dcfce7'}
                opacity={baris <= 2 ? 0.85 : 1}
              />
            </g>
          );
        })}

        {/* Keterangan bobot di bawah tabel */}
        <rect x="76" y="312" width="180" height="14" rx="7" fill="#dce9f6" />
      </g>

      {/* Angka hasil: satu-satunya "teks" di gambar, karena inilah yang membuat
          sistem ini berbeda dari daftar pengajuan biasa. Digeser ke bawah layar
          supaya tidak menutupi label kolom paling kanan. */}
      <g transform="rotate(3 500 340)">
        <rect x="418" y="300" width="132" height="58" rx="10" fill="#ffffff" opacity="0.98" />
        <rect x="432" y="314" width="102" height="9" rx="4.5" fill="#0b3fa8" opacity="0.85" />
        <rect x="432" y="332" width="72" height="7" rx="3.5" fill="#9dbcd8" />
      </g>
    </svg>
  );
}

/* ── 4. Keputusan & peringkat: tangga hasil dengan penerima di puncak ── */
function Peringkat() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <Defs id="gm4" />
      </defs>
      <rect width="600" height="400" fill="url(#gm4-langit)" />

      {/* Rumah sederhana di kiri: konteks warga penerima, bukan gedung kantor. */}
      <g>
        <rect x="0" y="150" width="240" height="150" fill="#dce9f6" />
        <path d="M22 150 L110 96 L198 150 Z" fill="#4a6d8f" />
        <rect x="40" y="150" width="140" height="96" fill="#ffffff" />
        <rect x="92" y="186" width="36" height="60" rx="3" fill="#5b7b9c" />
        <rect x="56" y="166" width="24" height="22" rx="2" fill="#f5d76e" />
        <rect x="140" y="166" width="24" height="22" rx="2" fill="#f5d76e" />
        {/* Tiga orang di depan rumah. Badan berhenti di garis tanah dan diberi
            leher, supaya tidak terlihat melayang seperti balon. */}
        {[
          { x: 70, r: 12, b: '#5b7b9c' },
          { x: 104, r: 14, b: '#0b3fa8' },
          { x: 138, r: 11, b: '#8fb0cc' },
        ].map((o) => (
          <g key={o.x}>
            <rect x={o.x - 4} y={o.r * 1.6 + 262} width="8" height={o.r} fill="#e8c9a8" />
            <circle cx={o.x} cy="272" r={o.r} fill="#e8c9a8" />
            <path
              d={`M${o.x - o.r - 6} 320 q3 -${o.r * 2.4} ${o.r + 6} -${o.r * 2.4} q${o.r + 6} 0 ${o.r + 6} ${o.r * 2.4} Z`}
              fill={o.b}
            />
          </g>
        ))}
        <path d="M0 320 H240 V400 H0 Z" fill="#b9cfe3" />
      </g>

      {/* Kartu keputusan di kanan */}
      <rect x="262" y="56" width="312" height="278" rx="14" fill="#ffffff" />
      <rect x="262" y="56" width="312" height="38" rx="14" fill="#0b3fa8" />
      <rect x="262" y="80" width="312" height="14" fill="#0b3fa8" />
      <rect x="282" y="68" width="150" height="9" rx="4.5" fill="#ffffff" opacity="0.9" />

      {/* Tangga peringkat */}
      {[
        { x: 474, h: 112, w: 78, warna: '#0b3fa8' },
        { x: 390, h: 82, w: 78, warna: '#5b7b9c' },
        { x: 306, h: 56, w: 78, warna: '#9dbcd8' },
      ].map((t) => (
        <g key={t.x}>
          <rect
            x={t.x}
            y={262 - t.h}
            width={t.w}
            height={t.h}
            rx="6"
            fill={t.warna}
            opacity={t.h === 112 ? 1 : 0.75}
          />
          <rect x={t.x + 16} y={262 - t.h + 16} width="46" height="8" rx="4" fill="#ffffff" opacity="0.85" />
        </g>
      ))}
      <rect x="290" y="262" width="272" height="6" rx="3" fill="#c9dcf0" />

      {/* Tanda terpilih di puncak */}
      <g>
        <circle className="gk-matahari" cx="513" cy="150" r="22" fill="#f5d76e" />
        <path
          d="M502 152 l8 8 l15 -17"
          fill="none"
          stroke="#7a5a00"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Baris keputusan */}
      <rect x="306" y="286" width="120" height="7" rx="3.5" fill="#c9dcf0" />
      <rect x="306" y="300" width="196" height="6" rx="3" fill="#e3eefb" />
    </svg>
  );
}

/* ── 5. Setelah disetujui: keputusan terkirim + saluran bersuara ──
   Bukan "dana diterima": sistem tidak punya status pencairan, dan
   menggambar uang yang belum tentu sampai adalah klaim yang tidak bisa
   dipegang halaman publik. Yang benar-benar ada: status disetujui di akun
   warga, diskusi dengan Ketua RT, dan panel pengaduan. */
function SetelahDisetujui() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <Defs id="gm5" />
        <clipPath id="gm5-layar">
          <rect x="96" y="44" width="252" height="300" rx="20" />
        </clipPath>
      </defs>
      <rect width="600" height="400" fill="url(#gm5-langit)" />

      {/* Meja */}
      <rect y="330" width="600" height="70" fill="#b9cfe3" />
      <rect y="330" width="600" height="5" fill="#9dbcd8" />

      {/* HP di kiri: layar status pengajuan */}
      <ellipse cx="222" cy="344" rx="122" ry="10" fill="#9dbcd8" opacity="0.5" />
      <rect x="84" y="30" width="276" height="328" rx="28" fill="#33415a" />
      <rect x="96" y="44" width="252" height="300" rx="20" fill="#ffffff" />

      <g clipPath="url(#gm5-layar)">
        {/* Kepala */}
        <rect x="96" y="44" width="252" height="54" fill="#0b3fa8" />
        <circle cx="124" cy="71" r="12" fill="#ffffff" opacity="0.9" />
        <rect x="146" y="60" width="120" height="8" rx="4" fill="#ffffff" opacity="0.9" />
        <rect x="146" y="76" width="76" height="6" rx="3" fill="#ffffff" opacity="0.5" />

        {/* Baris status: disetujui (hijau) di atas, menunggu, ditolak. */}
        {[
          { y: 116, warna: '#15803d', bg: '#dcfce7', lebar: 96 },
          { y: 164, warna: '#a16207', bg: '#fef3c7', lebar: 80 },
          { y: 212, warna: '#b91c1c', bg: '#fee2e2', lebar: 88 },
        ].map((s) => (
          <g key={s.y}>
            <rect x="112" y={s.y} width="220" height="40" rx="8" fill="#f7fafd" />
            <rect x="112" y={s.y} width="5" height="40" rx="2.5" fill={s.warna} />
            <circle cx="136" cy={s.y + 20} r="11" fill={s.bg} />
            <rect x="156" y={s.y + 11} width="94" height="6" rx="3" fill="#5b7b9c" />
            <rect x="156" y={s.y + 23} width="62" height="5" rx="2.5" fill="#c9dcf0" />
            <rect x="266" y={s.y + 13} width={s.lebar - 26} height="15" rx="7.5" fill={s.bg} />
          </g>
        ))}

        {/* Tombol diskusi dengan RT */}
        <rect x="112" y="268" width="220" height="28" rx="14" fill="#0b3fa8" />
        <circle cx="132" cy="282" r="7" fill="#ffffff" opacity="0.9" />
        <rect x="148" y="277" width="104" height="6" rx="3" fill="#ffffff" opacity="0.9" />
        <rect x="112" y="306" width="150" height="6" rx="3" fill="#dce9f6" />
      </g>

      {/* Kartu pengaduan di kanan: penerima tetap bisa bersuara */}
      <g>
        <rect x="366" y="150" width="196" height="168" rx="14" fill="#ffffff" />
        <rect x="366" y="150" width="196" height="36" rx="14" fill="#0b3fa8" />
        <rect x="366" y="172" width="196" height="14" fill="#0b3fa8" />
        <rect x="382" y="161" width="104" height="8" rx="4" fill="#ffffff" opacity="0.9" />
        {[208, 238, 268].map((y) => (
          <g key={y}>
            <circle cx="396" cy={y + 6} r="6" fill="#dce9f6" />
            <rect x="412" y={y} width="126" height="7" rx="3.5" fill="#9dbcd8" />
            <rect x="412" y={y + 12} width="84" height="5" rx="2.5" fill="#dce9f6" />
          </g>
        ))}
        <rect x="382" y="292" width="164" height="18" rx="9" fill="#dcfce7" />
      </g>

      {/* Centang: pengajuan sudah diputuskan */}
      <g>
        <circle cx="470" cy="94" r="34" fill="#ffffff" />
        <circle cx="470" cy="94" r="34" fill="none" stroke="#15803d" strokeWidth="3" opacity="0.45" />
        <path
          d="M454 94 l10 10 l22 -24"
          fill="none"
          stroke="#15803d"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/* Urutan tampil diekspor dari sini sebagai komponen pembungkus, bukan sebagai
   konstanta: file yang mengekspor komponen DAN konstanta mematikan Fast
   Refresh (aturan react-refresh/only-export-components). */
export const GaleriDaftarIsi = DaftarIsi;
export const GaleriVerifikasi = Verifikasi;
export const GaleriHitungSaw = HitungSaw;
export const GaleriPeringkat = Peringkat;
export const GaleriSetelahDisetujui = SetelahDisetujui;
