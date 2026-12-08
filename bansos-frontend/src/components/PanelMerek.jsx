/* ─── Panel Merek Bersama ────────────────────────────────────────────────────
   Panel biru yang muncul di halaman Login dan Register. Isinya sama (logo,
   wordmark, satu heading, satu paragraf), yang berbeda hanya kalimatnya.

   Diekstrak karena sebelumnya dua halaman menyalin ~120 baris JSX panel yang
   sama, dengan nilai yang sedikit berbeda (40px vs 44px logo, #D6E9FF vs
   rgba putih). Dua salinan seperti itu selalu menyimpang lagi di perubahan
   berikutnya.

   Aurora hanya dipasang kalau perangkat sanggup — lihat `pakaiAurora`.
   ─────────────────────────────────────────────────────────────────────────── */
import { useState } from 'react';
import Aurora from './Aurora';
import { pakaiAurora } from './pakaiAurora';
import Ikon from './Ikon';
import './panel-merek.css';

/**
 * @param {React.ReactNode} judul    heading besar (boleh berisi <span> per baris)
 * @param {string} lede              satu paragraf penjelas
 * @param {Array<{ikon:string,teks:string}>} fakta  daftar butir berikon
 * @param {string} peran             label kecil di bawah wordmark
 * @param {React.ReactNode} kaki     baris paling bawah
 * @param {boolean} aurora           paksa hidup/matikan aurora (default: deteksi)
 */
export default function PanelMerek({
  judul,
  lede,
  fakta = [],
  peran = 'Sistem Terpadu',
  kaki,
  aurora,
  className = '',
}) {
  const [deteksi] = useState(pakaiAurora);
  const aktif = aurora === undefined ? deteksi : aurora;

  return (
    <section className={`pm-panel ${className}`} aria-label="Tentang BansosHub">
      {aktif && (
        <div className="pm-panel__aurora" aria-hidden="true">
          <Aurora
            colorStops={['#93c5fd', '#2563eb', '#0c2d6b']}
            amplitude={1.1}
            blend={0.55}
            speed={0.5}
            height={0.62}
            glow={0.95}
            brightness={1.15}
            layers={2}
            direction="top"
            mouseInteraction={false}
            intro={false}
            opacity={1}
          />
        </div>
      )}
      <div className="pm-panel__scrim" aria-hidden="true" />

      {/* Logo: kotak kaca biru dengan ikon hub, lalu wordmark dua warna. */}
      <div className="pm-panel__atas">
        <div className="pm-panel__mark">
          <Ikon nama="hub" isi ukuran={24} warna="#93c5fd" />
        </div>
        <div>
          <div className="pm-panel__nama">
            BANSOS<span style={{ color: '#93c5fd' }}>HUB</span>
          </div>
          <div className="pm-panel__peran">{peran}</div>
        </div>
      </div>

      <div className="pm-panel__isi">
        <div className="pm-panel__judul">{judul}</div>
        {lede && <p className="pm-panel__lede">{lede}</p>}
        {fakta.length > 0 && (
          <ul className="pm-panel__fakta">
            {fakta.map((f) => (
              <li key={f.teks}>
                <Ikon nama={f.ikon} ukuran={17} />
                <span>{f.teks}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {kaki && <div className="pm-panel__kaki">{kaki}</div>}
    </section>
  );
}
