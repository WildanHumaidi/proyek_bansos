/* ─── Ilustrasi galeri ──────────────────────────────────────────────────────
   Lima adegan lebar (3:2) untuk galeri. Ini yang membuat halaman terasa
   bergambar, bukan berteks: orang, rumah, dan benda yang dikenali warga.

   Gaya: bentuk datar, tanpa garis luar, tanpa detail wajah, palet sama dengan
   ilustrasi hero (#5b7b9c, #4a6d8f, #b9cfe3, #9dbcd8, #e3eefb) + satu aksen
   biru #0b3fa8. Tidak ada gradien rumit: bidang warna yang tegas.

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

/* ── 1. Kampung: deretan rumah dengan jalan ── */
function Kampung() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <Defs id="gm1" />
      <rect width="600" height="400" fill="url(#gm1-langit)" />
      {/* Matahari */}
      <circle className="gk-matahari" cx="500" cy="70" r="34" fill="#ffffff" opacity="0.85" />
      {/* Bukit */}
      <path d="M0 250 q70 -46 140 -20 q70 26 140 -10 q80 -40 160 6 q60 26 160 -6 V400 H0 Z" fill="#b9cfe3" />
      {/* Rumah kiri: diberi pintu dan jendela supaya terbaca rumah, bukan kotak */}
      <g>
        <rect x="60" y="196" width="96" height="96" fill="#9dbcd8" />
        <path d="M52 196 L108 152 L164 196 Z" fill="#4a6d8f" />
        <rect x="96" y="242" width="26" height="50" fill="#4a6d8f" />
        <rect x="72" y="216" width="20" height="18" fill="#f5d76e" />
        <rect x="72" y="216" width="20" height="18" fill="none" stroke="#5b7b9c" strokeWidth="2" />
        <rect x="128" y="216" width="20" height="18" fill="#f5d76e" />
        <rect x="128" y="216" width="20" height="18" fill="none" stroke="#5b7b9c" strokeWidth="2" />
      </g>
      {/* Rumah tengah (lebih besar) */}
      <g>
        <rect x="196" y="164" width="132" height="128" fill="#c9dcf0" />
        <path d="M186 164 L262 106 L338 164 Z" fill="#5b7b9c" />
        <rect x="228" y="212" width="30" height="80" fill="#4a6d8f" />
        <rect x="276" y="196" width="34" height="30" fill="#9dbcd8" />
        <rect x="276" y="240" width="34" height="30" fill="#9dbcd8" />
        {/* Cerobong: turun melewati garis atap supaya benar-benar menembus,
            bukan menempel seperti stiker. */}
        <rect x="298" y="112" width="16" height="44" fill="#4a6d8f" />
        <rect x="294" y="108" width="24" height="8" rx="2" fill="#3b5872" />
        {/* Asap: naik pelan dan memudar. */}
        <g className="gk-asap" fill="#ffffff">
          <circle cx="306" cy="96" r="7" opacity="0.75" />
          <circle cx="312" cy="82" r="9" opacity="0.55" />
          <circle cx="318" cy="66" r="11" opacity="0.35" />
        </g>
      </g>
      {/* Rumah kanan */}
      <g>
        <rect x="360" y="206" width="104" height="86" fill="#9dbcd8" />
        <path d="M352 206 L412 168 L472 206 Z" fill="#5b7b9c" />
        <rect x="386" y="238" width="26" height="26" fill="#5b7b9c" />
      </g>
      {/* Menara air di kejauhan: bak di atas tiang berkaki empat. Sebelumnya
          hanya tiang dengan bola, yang terbaca sebagai apa saja. */}
      <g opacity="0.9">
        <rect x="506" y="196" width="44" height="34" rx="6" fill="#c9dcf0" />
        <rect x="506" y="196" width="44" height="8" fill="#b9cfe3" />
        <path d="M512 230 L508 292 M544 230 L548 292 M522 230 L520 292 M534 230 L536 292"
              stroke="#9dbcd8" strokeWidth="4" strokeLinecap="round" />
        <path d="M506 246 H550 M510 266 H546" stroke="#9dbcd8" strokeWidth="3" />
      </g>
      {/* Jalan */}
      <path d="M0 292 H600 V400 H0 Z" fill="#e3eefb" />
      <path d="M0 316 H600" stroke="#ffffff" strokeWidth="3" strokeDasharray="26 22" />
      {/* Pepohonan */}
      <g fill="#5b7b9c">
        <circle cx="40" cy="286" r="26" />
        <circle cx="76" cy="298" r="18" />
        <circle cx="560" cy="290" r="22" />
      </g>
      <g fill="#4a6d8f">
        <rect x="34" y="300" width="8" height="26" />
        <rect x="556" y="302" width="7" height="24" />
      </g>
    </svg>
  );
}

/* ── 2. Musyawarah: tiga orang duduk di meja dengan dokumen ── */
function Musyawarah() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <Defs id="gm2" />
      <rect width="600" height="400" fill="url(#gm2-langit)" />
      {/* Dinding ruang */}
      <rect y="60" width="600" height="240" fill="#dce9f6" />
      <rect y="60" width="600" height="8" fill="#b9cfe3" />
      {/* Papan di dinding: diberi bingkai dan dua penyangga, jadi ia tergantung
          di dinding — bukan mengambang di belakang kepala orang. */}
      <rect x="206" y="96" width="188" height="94" rx="4" fill="#9dbcd8" />
      <rect x="210" y="100" width="180" height="86" rx="2" fill="#ffffff" opacity="0.95" />
      {/* Braket: dua siku pendek di sisi atas papan, menempel ke dinding. */}
      <rect x="230" y="90" width="18" height="8" rx="2" fill="#5b7b9c" />
      <rect x="352" y="90" width="18" height="8" rx="2" fill="#5b7b9c" />
      <rect x="228" y="122" width="90" height="6" rx="3" fill="#9dbcd8" />
      <rect x="228" y="138" width="140" height="5" rx="2.5" fill="#b9cfe3" />
      <rect x="228" y="152" width="120" height="5" rx="2.5" fill="#b9cfe3" />
      <rect x="228" y="166" width="70" height="5" rx="2.5" fill="#0b3fa8" opacity="0.6" />

      {/* Tiga orang */}
      {[
        { x: 112, kepala: 196, badan: 240, warna: '#5b7b9c', kain: '#4a6d8f' },
        { x: 300, kepala: 186, badan: 234, warna: '#0b3fa8', kain: '#062b6e' },
        { x: 480, kepala: 200, badan: 244, warna: '#8fb0cc', kain: '#33546f' },
      ].map((o, i) => (
        <g key={i}>
          {/* Kepala */}
          <circle cx={o.x} cy={o.kepala} r="22" fill="#e8c9a8" />
          {/* Wajah minimal: dua mata dan satu lengkung mulut. Tanpa ini kepala
              terbaca sebagai bola kosong, bukan orang. */}
          <circle cx={o.x - 8} cy={o.kepala - 2} r="2.4" fill="#33415a" />
          <circle cx={o.x + 8} cy={o.kepala - 2} r="2.4" fill="#33415a" />
          <path
            d={`M${o.x - 8} ${o.kepala + 9} q8 6 16 0`}
            fill="none"
            stroke="#33415a"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Hijab/rambut */}
          <path
            d={`M${o.x - 24} ${o.kepala + 4} q0 -30 24 -30 q24 0 24 30 q-12 -12 -24 -12 q-12 0 -24 12 Z`}
            fill={o.kain}
          />
          {/* Badan */}
          <path
            d={`M${o.x - 30} ${o.badan + 44} q6 -44 30 -44 q24 0 30 44 Z`}
            fill={o.warna}
          />
          {/* Lengan yang berakhir di meja: tanpa ini badan berhenti sebagai
              gumpalan dan orangnya terlihat mengambang. */}
          <path
            d={`M${o.x - 26} ${o.badan + 16} q-8 22 -2 30`}
            fill="none"
            stroke={o.warna}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={`M${o.x + 26} ${o.badan + 16} q8 22 2 30`}
            fill="none"
            stroke={o.warna}
            strokeWidth="12"
            strokeLinecap="round"
          />

        </g>
      ))}

      {/* Meja: permukaan meja digambar SETELAH orang (memang benar secara
          kedalaman), tapi tangan duduk di ATASNYA — jadi tangan digambar ulang
          di lapisan paling atas di bawah ini. */}
      <rect x="40" y="292" width="520" height="16" rx="6" fill="#4a6d8f" />
      <rect x="40" y="308" width="520" height="10" fill="#3b5872" />

      {/* Tangan di atas permukaan meja: digambar setelah meja supaya benar-benar
          terlihat menumpu, bukan tenggelam di baliknya. */}
      {[
        { x: 112, warna: '#5b7b9c' },
        { x: 300, warna: '#0b3fa8' },
        { x: 480, warna: '#8fb0cc' },
      ].map((o, i) => (
        <g key={`tangan-${i}`}>
          <circle cx={o.x - 28} cy={292} r="7" fill="#e8c9a8" />
          <circle cx={o.x + 28} cy={292} r="7" fill="#e8c9a8" />
        </g>
      ))}

      {/* Dokumen di meja */}
      <g>
        <rect x="147" y="268" width="60" height="42" rx="3" fill="#c9dcf0" transform="rotate(-6 180 286)" />
        <rect x="150" y="264" width="60" height="44" rx="3" fill="#ffffff" transform="rotate(-6 180 286)" />
        <rect x="162" y="276" width="34" height="4" rx="2" fill="#b9cfe3" transform="rotate(-6 180 286)" />
        <rect x="162" y="286" width="26" height="4" rx="2" fill="#b9cfe3" transform="rotate(-6 180 286)" />
      </g>
      <g>
        <rect x="330" y="268" width="54" height="40" rx="3" fill="#ffffff" transform="rotate(4 357 288)" />
        <rect x="340" y="280" width="30" height="4" rx="2" fill="#b9cfe3" transform="rotate(4 357 288)" />
      </g>
      {/* Pulpen */}
      <rect x="272" y="278" width="44" height="5" rx="2.5" fill="#0b3fa8" transform="rotate(-12 294 280)" />
      {/* Lantai */}
      <rect y="316" width="600" height="84" fill="#e3eefb" />
    </svg>
  );
}

/* ── 3. Rumah warga: satu rumah dari dekat, jendela menyala ── */
function RumahWarga() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <Defs id="gm3" />
      <rect width="600" height="400" fill="url(#gm3-langit)" />
      {/* Pohon besar di kiri */}
      <g>
        <rect x="72" y="210" width="16" height="120" fill="#4a6d8f" />
        <circle cx="80" cy="180" r="58" fill="#5b7b9c" />
        <circle cx="42" cy="208" r="36" fill="#4a6d8f" />
        <circle cx="120" cy="206" r="32" fill="#4a6d8f" />
        {/* Daun bagian atas: tiga bulatan lebih kecil, memberi tepi yang tidak
            bulat sempurna. */}
        <circle cx="60" cy="146" r="26" fill="#6b8fb0" />
        <circle cx="104" cy="152" r="22" fill="#6b8fb0" />
        <circle cx="86" cy="170" r="20" fill="#5b7b9c" />
      </g>

      {/* Rumah */}
      <g>
        <rect x="190" y="150" width="290" height="176" fill="#ffffff" />
        <rect x="190" y="150" width="290" height="176" fill="#c9dcf0" opacity="0.5" />
        {/* Atap */}
        <path d="M170 150 L335 66 L500 150 Z" fill="#4a6d8f" />
        <path d="M170 150 H500" stroke="#3b5872" strokeWidth="5" />
        {/* Pintu */}
        <rect x="300" y="230" width="70" height="96" rx="4" fill="#5b7b9c" />
        <circle cx="358" cy="282" r="4" fill="#ffffff" />
        {/* Jendela menyala */}
        <g>
          <rect x="214" y="196" width="62" height="56" rx="3" fill="#f5d76e" />
          <rect x="214" y="196" width="62" height="56" rx="3" fill="none" stroke="#4a6d8f" strokeWidth="4" />
          <path d="M245 196 V252 M214 224 H276" stroke="#4a6d8f" strokeWidth="4" />
        </g>
        <g>
          <rect x="396" y="196" width="62" height="56" rx="3" fill="#f5d76e" />
          <rect x="396" y="196" width="62" height="56" rx="3" fill="none" stroke="#4a6d8f" strokeWidth="4" />
          <path d="M427 196 V252 M396 224 H458" stroke="#4a6d8f" strokeWidth="4" />
        </g>
      </g>

      {/* Tanah + jalan setapak */}
      <path d="M0 326 H600 V400 H0 Z" fill="#b9cfe3" />
      <path d="M300 326 h70 l14 74 h-98 Z" fill="#e3eefb" />

      {/* Semak */}
      <g fill="#5b7b9c">
        <circle cx="172" cy="336" r="20" />
        <circle cx="510" cy="332" r="24" />
        <circle cx="546" cy="342" r="16" />
      </g>

      {/* Jemuran kecil di kanan */}
      <g stroke="#9dbcd8" strokeWidth="2">
        <line x1="486" y1="240" x2="582" y2="252" />
      </g>
      <g fill="#ffffff">
        <rect x="500" y="242" width="22" height="26" rx="2" />
        <rect x="538" y="246" width="18" height="22" rx="2" />
      </g>
    </svg>
  );
}

/* ── 4. Papan pengumuman: papan dengan kertas-kertas ditempel ── */
function PapanPengumuman() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <Defs id="gm4" />
      <rect width="600" height="400" fill="url(#gm4-langit)" />
      {/* Dinding */}
      <rect y="0" width="600" height="400" fill="#dce9f6" />
      {/* Papan berdiri: dua kaki ke lantai + bayangan, supaya ia benda, bukan
          tangkapan layar yang ditempel. */}
      <rect x="60" y="40" width="480" height="300" rx="6" fill="#4a6d8f" />
      <rect x="72" y="52" width="456" height="276" fill="#e3eefb" />
      <rect x="150" y="340" width="14" height="60" rx="3" fill="#3b5872" />
      <rect x="436" y="340" width="14" height="60" rx="3" fill="#3b5872" />
      <ellipse cx="300" cy="402" rx="230" ry="14" fill="#9dbcd8" opacity="0.45" />

      {/* Kertas 1: paling besar */}
      <g className="gk-kertas" transform="rotate(-2 200 140)">
        <rect x="100" y="76" width="200" height="130" fill="#ffffff" />
        <rect x="116" y="94" width="128" height="12" rx="2" fill="#0b3fa8" />
        <rect x="116" y="116" width="168" height="6" rx="2" fill="#b9cfe3" />
        <rect x="116" y="130" width="150" height="6" rx="2" fill="#b9cfe3" />
        <rect x="116" y="144" width="160" height="6" rx="2" fill="#b9cfe3" />
        {/* Cap "PENTING": satu aksen kecil yang memberi papan ini arti. */}
        <rect x="116" y="162" width="16" height="16" rx="3" fill="#b91c1c" opacity="0.8" />
        <rect x="138" y="167" width="62" height="6" rx="3" fill="#b91c1c" opacity="0.55" />
        {/* Selotip */}
        <rect x="182" y="66" width="36" height="14" fill="#ffffff" opacity="0.7" transform="rotate(-6 200 73)" />
      </g>

      {/* Kertas 2 */}
      <g transform="rotate(3 400 130)">
        <rect x="330" y="70" width="160" height="112" fill="#fdfcf7" />
        <rect x="344" y="86" width="88" height="8" rx="2" fill="#4a6d8f" />
        <rect x="344" y="102" width="128" height="5" rx="2.5" fill="#b9cfe3" />
        <rect x="344" y="114" width="110" height="5" rx="2.5" fill="#b9cfe3" />
        <rect x="344" y="126" width="120" height="5" rx="2.5" fill="#b9cfe3" />
        <circle cx="460" cy="162" r="12" fill="#b91c1c" opacity="0.7" />
        <rect x="386" y="60" width="30" height="12" fill="#ffffff" opacity="0.7" />
      </g>

      {/* Kertas 3: sobekan kontak */}
      <g transform="rotate(-1 200 260)">
        <rect x="96" y="222" width="150" height="86" fill="#ffffff" />
        <rect x="110" y="236" width="70" height="8" rx="2" fill="#4a6d8f" />
        {/* Sobekan */}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={110 + i * 26} y="254" width="20" height="44" fill="#e3eefb" />
            <rect x={114 + i * 26} y="266" width="12" height="4" rx="2" fill="#9dbcd8" />
            <rect x={114 + i * 26} y="276" width="12" height="4" rx="2" fill="#9dbcd8" />
          </g>
        ))}
      </g>

      {/* Kertas 4 */}
      <g transform="rotate(2 440 280)">
        <rect x="356" y="212" width="140" height="88" fill="#ffffff" />
        <rect x="370" y="226" width="60" height="7" rx="3" fill="#0b3fa8" opacity="0.8" />
        <rect x="370" y="242" width="104" height="5" rx="2.5" fill="#b9cfe3" />
        <rect x="370" y="254" width="92" height="5" rx="2.5" fill="#b9cfe3" />
        <rect x="370" y="266" width="100" height="5" rx="2.5" fill="#b9cfe3" />
      </g>

      {/* Paku payung */}
      {[
        [140, 82],
        [340, 74],
        [430, 76],
        [120, 232],
        [500, 218],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="5" fill="#b91c1c" opacity="0.75" />
      ))}
    </svg>
  );
}

/* ── 5. Antar dokumen: dua tangan menyerahkan map ── */
function AntarDokumen() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" role="presentation">
      <Defs id="gm5" />
      <rect width="600" height="400" fill="url(#gm5-langit)" />
      {/* Latar meja */}
      <rect y="230" width="600" height="170" fill="#b9cfe3" />
      <rect y="230" width="600" height="6" fill="#9dbcd8" />

      {/* Tangan pemberi (kiri) */}
      <g>
        <path d="M0 150 q60 -12 96 22 l10 44 q-52 14 -106 -6 Z" fill="#0b3fa8" />
        <path d="M92 176 q30 -8 54 8 q10 8 4 20 q-8 14 -28 10 l-30 -8 Z" fill="#e8c9a8" />
      </g>

      {/* Map/dokumen yang diserahkan */}
      <g transform="rotate(-5 300 210)">
        <rect x="196" y="150" width="212" height="128" rx="6" fill="#f5d76e" />
        <rect x="196" y="150" width="212" height="24" rx="6" fill="#e0bf4f" />
        <rect x="216" y="192" width="120" height="8" rx="3" fill="#ffffff" opacity="0.9" />
        <rect x="216" y="210" width="164" height="6" rx="3" fill="#ffffff" opacity="0.65" />
        <rect x="216" y="226" width="140" height="6" rx="3" fill="#ffffff" opacity="0.65" />
        <rect x="216" y="248" width="70" height="16" rx="4" fill="#0b3fa8" opacity="0.75" />
      </g>

      {/* Tangan penerima (kanan) */}
      <g>
        <path d="M600 158 q-64 -14 -104 24 l-8 46 q56 16 112 -6 Z" fill="#5b7b9c" />
        <path d="M504 184 q-34 -6 -56 12 q-10 8 -2 20 q8 12 28 8 l32 -10 Z" fill="#d9b48f" />
      </g>

      {/* Bayangan di bawah map */}
      <ellipse cx="304" cy="292" rx="120" ry="14" fill="#9dbcd8" opacity="0.5" />

      {/* Notifikasi kecil: tanda selesai */}
      <g>
        <circle cx="470" cy="112" r="26" fill="#ffffff" opacity="0.95" />
        <circle cx="470" cy="112" r="26" fill="none" stroke="#15803d" strokeWidth="3" opacity="0.5" />
        <path
          d="M458 112 l8 8 l16 -18"
          fill="none"
          stroke="#15803d"
          strokeWidth="4"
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
export const GaleriKampung = Kampung;
export const GaleriMusyawarah = Musyawarah;
export const GaleriRumah = RumahWarga;
export const GaleriPapan = PapanPengumuman;
export const GaleriDokumen = AntarDokumen;