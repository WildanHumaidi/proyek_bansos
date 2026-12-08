import { useEffect, useRef } from 'react';
import '../landing/langit-hidup.css';

/* ─── Langit hidup ──────────────────────────────────────────────────────────
   Tiga lapisan cuaca yang bergerak sendiri terus-menerus, bukan menunggu
   kursor: awan berarak, burung melintas, dan cahaya matahari yang bernapas.

   Kenapa dibuat: parallax saja membuat hero terasa seperti foto yang digeser.
   Yang membuat pemandangan terasa hidup adalah benda yang bergerak tanpa
   disentuh — awan yang berpindah, burung yang menyeberang.

   Semua elemen murni dekoratif dan aria-hidden. Kalau pengguna meminta gerak
   dikurangi, semuanya berhenti di posisi akhirnya (bukan hilang).
   ─────────────────────────────────────────────────────────────────────────── */

/* Awan: satu bentuk dasar, dipakai ulang dengan ukuran, tinggi, kecepatan, dan
   jeda berbeda. Angka-angka ini sengaja tidak rata supaya tidak terbaca sebagai
   pola yang berulang. */
const AWAN = [
  { atas: '12%', skala: 1, durasi: 96, jeda: -18, opasitas: 0.72 },
  { atas: '22%', skala: 0.62, durasi: 74, jeda: -52, opasitas: 0.55 },
  { atas: '6%', skala: 1.35, durasi: 132, jeda: -80, opasitas: 0.42 },
  { atas: '31%', skala: 0.48, durasi: 62, jeda: -30, opasitas: 0.6 },
  { atas: '17%', skala: 0.82, durasi: 112, jeda: -100, opasitas: 0.5 },
];

/* Burung: tiga baris dengan tinggi, kecepatan, dan jarak berbeda, supaya
   terlihat seperti beberapa ekor yang terbang sendiri-sendiri, bukan satu
   formasi yang disalin. */
const BURUNG = [
  { atas: '18%', skala: 1, durasi: 26, jeda: -6 },
  { atas: '23%', skala: 0.75, durasi: 34, jeda: -20 },
  { atas: '15%', skala: 1.15, durasi: 22, jeda: -13 },
];

function Awan({ atas, skala, durasi, jeda, opasitas }) {
  return (
    <svg
      className="lh-awan"
      viewBox="0 0 220 90"
      aria-hidden="true"
      style={{
        top: atas,
        '--lh-skala': skala,
        '--lh-durasi': `${durasi}s`,
        '--lh-jeda': `${jeda}s`,
        opacity: opasitas,
      }}
    >
      {/* Satu awan terdiri dari beberapa bulatan yang saling menumpuk. Garis
          luarnya tidak digambar: di langit pucat, tepi tegas terbaca sebagai
          stiker, bukan awan. */}
      {/* Bayangan awan dibuat dari satu lapis elips gelap di belakang, bukan
          filter drop-shadow: hasilnya sama tapi tidak dihitung ulang tiap
          frame saat awan bergerak. */}
      <g fill="#d3e2f2">
        <ellipse cx="62" cy="62" rx="46" ry="26" />
        <ellipse cx="106" cy="50" rx="40" ry="30" />
        <ellipse cx="148" cy="59" rx="44" ry="24" />
      </g>
      <g fill="currentColor">
        <ellipse cx="60" cy="58" rx="46" ry="26" />
        <ellipse cx="104" cy="46" rx="40" ry="30" />
        <ellipse cx="146" cy="55" rx="44" ry="24" />
        <ellipse cx="180" cy="62" rx="30" ry="18" />
        <ellipse cx="34" cy="66" rx="28" ry="16" />
      </g>
    </svg>
  );
}

function Burung({ atas, skala, durasi, jeda }) {
  return (
    <svg
      className="lh-burung"
      viewBox="0 0 60 20"
      aria-hidden="true"
      style={{
        top: atas,
        '--lh-skala': skala,
        '--lh-durasi': `${durasi}s`,
        '--lh-jeda': `${jeda}s`,
      }}
    >
      {/* Tiga burung kecil dalam satu baris. Sayapnya digerakkan oleh animasi
          pada grup, bukan oleh gambar terpisah. */}
      <g className="lh-burung__sayap" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M4 10 q5 -7 10 0 q5 -7 10 0" />
        <path d="M30 6 q4 -5 8 0 q4 -5 8 0" />
        <path d="M44 14 q3 -4 6 0 q3 -4 6 0" />
      </g>
    </svg>
  );
}

export default function LangitHidup({ refLangit }) {
  const ref = useRef(null);

  /* Satu-satunya pekerjaan JS di sini: memindahkan titik cahaya matahari
     mengikuti kursor, sangat pelan. Kalau JS dimatikan, matahari tetap ada di
     tempatnya — tidak ada yang hilang. */
  useEffect(() => {
    const el = ref.current;
    const hero = refLangit?.current || el?.closest('.lp-hero');
    if (!el || !hero) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const langkah = () => {
      // Pegerakan mendekati target, bukan mengikuti langsung: cahaya yang
      // menempel persis di kursor terasa seperti kursor, bukan seperti matahari.
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      el.style.setProperty('--lh-mx', `${cx.toFixed(2)}px`);
      el.style.setProperty('--lh-my', `${cy.toFixed(2)}px`);
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.4 ? requestAnimationFrame(langkah) : 0;
    };

    const onMove = (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 90;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 60;
      if (!raf) raf = requestAnimationFrame(langkah);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [refLangit]);

  return (
    <div className="lh-langit" ref={ref} aria-hidden="true">
      {/* Cahaya matahari: satu bulatan besar yang bernapas pelan dan bergeser
          sedikit mengikuti kursor. */}
      <div className="lh-matahari" />

      {/* Awan berarak dari kiri ke kanan tanpa henti. */}
      {AWAN.map((a, i) => (
        <Awan key={`awan-${i}`} {...a} />
      ))}

      {/* Burung menyeberang lebih cepat dan lebih tipis. */}
      {BURUNG.map((b, i) => (
        <Burung key={`burung-${i}`} {...b} />
      ))}
    </div>
  );
}