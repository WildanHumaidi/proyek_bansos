/* ─── Gambar kartu ──────────────────────────────────────────────────────────
   Tiga ilustrasi SVG untuk tiga kartu. Digambar sebagai bidang penuh, bukan
   ikon di tengah kotak: kartu yang isinya satu ikon kecil akan selalu terasa
   kosong, sekecil apa pun teks di bawahnya.

   Semua memakai palet yang sama dengan ilustrasi kampung di hero
   (#5b7b9c, #4a6d8f, #b9cfe3, #e3eefb) supaya halaman terasa satu keluarga.
   ─────────────────────────────────────────────────────────────────────────── */

/* ── 1. Formulir di HP: layar dengan baris isian yang terisi sendiri ─────── */

export function GambarFormulir() {
  return (
    <svg viewBox="0 0 400 300" className="lk-gambar" role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id="gf-langit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e3eefb" />
          <stop offset="100%" stopColor="#cfe0f7" />
        </linearGradient>
        <clipPath id="gf-layar">
          <rect x="150" y="42" width="100" height="216" rx="14" />
        </clipPath>
      </defs>

      <rect width="400" height="300" fill="url(#gf-langit)" />

      {/* Bukit di belakang: memberi kedalaman, bukan latar rata. */}
      <path d="M0 246 q58 -34 118 -12 q62 23 124 -6 q58 -27 158 8 V300 H0 Z" fill="#b9cfe3" />
      <path d="M0 268 q84 -22 154 -4 q76 20 146 -2 q56 -17 100 4 V300 H0 Z" fill="#9dbcd8" />

      {/* Badan HP */}
      <rect x="142" y="34" width="116" height="232" rx="20" fill="#33415a" />
      <rect x="150" y="42" width="100" height="216" rx="14" fill="#ffffff" />

      <g clipPath="url(#gf-layar)">
        {/* Kepala formulir */}
        <rect x="150" y="42" width="100" height="34" fill="#0b3fa8" />
        <circle cx="166" cy="59" r="8" fill="#ffffff" opacity="0.9" />
        <rect x="180" y="53" width="54" height="5" rx="2.5" fill="#ffffff" opacity="0.85" />
        <rect x="180" y="62" width="36" height="4" rx="2" fill="#ffffff" opacity="0.5" />

        {/* Baris isian yang "terisi sendiri" — tiap baris tumbuh bergantian */}
        {[86, 106, 126, 146, 166].map((y, i) => (
          <g key={y}>
            <rect x="160" y={y} width="30" height="4" rx="2" fill="#b9cfe3" />
            <rect
              className="lk-isi"
              x="160"
              y={y + 8}
              width={i % 2 === 0 ? 70 : 54}
              height="9"
              rx="4.5"
              fill={i % 2 === 0 ? '#0b3fa8' : '#dce9f6'}
              style={{ animationDelay: `${i * 0.42}s` }}
            />
          </g>
        ))}

        {/* Tombol kirim */}
        <rect className="lk-tombol" x="160" y="222" width="78" height="20" rx="10" fill="#0b3fa8" />
      </g>

      {/* Cahaya layar */}
      <rect x="150" y="42" width="100" height="216" rx="14" fill="url(#gf-langit)" opacity="0.12" />
    </svg>
  );
}

/* ── 2. Timbangan: dua piring yang bergerak naik-turun sendiri, berakhir rata ── */

export function GambarTimbangan() {
  return (
    <svg viewBox="0 0 400 300" className="lk-gambar" role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id="gt-langit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e3eefb" />
          <stop offset="100%" stopColor="#cfe0f7" />
        </linearGradient>
      </defs>

      <rect width="400" height="300" fill="url(#gt-langit)" />

      {/* Lingkaran panduan di belakang: menandakan "sejajar". */}
      <circle cx="200" cy="140" r="106" fill="none" stroke="#b9cfe3" strokeWidth="1.5" />
      <circle cx="200" cy="140" r="76" fill="none" stroke="#b9cfe3" strokeWidth="1.5" opacity="0.6" />

      {/* Tiang dan lengan */}
      <rect x="197" y="96" width="6" height="128" rx="3" fill="#33415a" />
      <rect x="130" y="96" width="140" height="6" rx="3" fill="#33415a" />
      <circle cx="200" cy="99" r="8" fill="#0b3fa8" />

      {/* Piring kiri: turun */}
      <g className="lk-piring-kiri">
        <line x1="146" y1="102" x2="146" y2="140" stroke="#5b7b9c" strokeWidth="2" />
        <rect x="112" y="140" width="68" height="24" rx="8" fill="#5b7b9c" />
        <rect x="122" y="130" width="48" height="12" rx="5" fill="#9dbcd8" />
      </g>

      {/* Piring kanan: naik */}
      <g className="lk-piring-kanan">
        <line x1="254" y1="102" x2="254" y2="140" stroke="#5b7b9c" strokeWidth="2" />
        <rect x="220" y="140" width="68" height="24" rx="8" fill="#5b7b9c" />
        <rect x="230" y="130" width="48" height="12" rx="5" fill="#9dbcd8" />
      </g>

      {/* Garis kesejajaran di bawah, muncul terakhir. */}
      <rect
        className="lk-rata"
        x="112"
        y="210"
        width="176"
        height="4"
        rx="2"
        fill="#0b3fa8"
        opacity="0.85"
      />
    </svg>
  );
}

/* ── 3. Garis waktu: titik status yang menyala berurutan ─────────────────── */

export function GambarLiniMasa() {
  return (
    <svg viewBox="0 0 400 300" className="lk-gambar" role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id="gl-langit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e3eefb" />
          <stop offset="100%" stopColor="#cfe0f7" />
        </linearGradient>
      </defs>

      <rect width="400" height="300" fill="url(#gl-langit)" />

      {/* Jalur */}
      <path
        d="M52 214 C 118 214, 128 132, 200 132 S 288 76, 348 76"
        fill="none"
        stroke="#b9cfe3"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Jejak yang sudah dilalui: tumbuh dari kiri ke kanan. */}
      <path
        className="lk-jejak"
        d="M52 214 C 118 214, 128 132, 200 132 S 288 76, 348 76"
        fill="none"
        stroke="#0b3fa8"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Titik status, menyala berurutan */}
      {[
        { cx: 52, cy: 214, delay: '0s' },
        { cx: 200, cy: 132, delay: '0.55s' },
        { cx: 348, cy: 76, delay: '1.1s' },
      ].map((t) => (
        <g key={`${t.cx}-${t.cy}`} className="lk-titik" style={{ animationDelay: t.delay }}>
          <circle cx={t.cx} cy={t.cy} r="16" fill="#0b3fa8" opacity="0.16" />
          <circle cx={t.cx} cy={t.cy} r="9" fill="#ffffff" stroke="#0b3fa8" strokeWidth="4" />
        </g>
      ))}

      {/* Kartu status kecil di ujung, seperti notifikasi. */}
      <g className="lk-kartu-status">
        <rect x="242" y="196" width="128" height="58" rx="12" fill="#ffffff" />
        <rect x="242" y="196" width="128" height="58" rx="12" fill="none" stroke="#b9cfe3" />
        <circle cx="262" cy="216" r="9" fill="#15803d" opacity="0.18" />
        <path d="M258 216 l3 3 l6 -7" stroke="#15803d" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="278" y="210" width="60" height="6" rx="3" fill="#33415a" />
        <rect x="278" y="222" width="42" height="5" rx="2.5" fill="#9dbcd8" />
        <rect x="256" y="236" width="96" height="6" rx="3" fill="#dce9f6" />
      </g>
    </svg>
  );
}