/* ─── Panel Merek Bersama ────────────────────────────────────────────────────
   Panel kiri (gelap, ber-aurora) yang muncul di Login dan Register. Isinya
   sama bentuknya (badge logo, wordmark, satu heading, satu paragraf, daftar
   fakta), yang berbeda hanya kalimatnya.

   Diekstrak karena sebelumnya dua halaman menyalin ~120 baris JSX panel yang
   sama, dengan nilai yang sedikit berbeda (40px vs 44px logo, #D6E9FF vs
   rgba putih). Dua salinan seperti itu selalu menyimpang lagi di perubahan
   berikutnya.

   Aurora hanya dipasang kalau perangkat sanggup — lihat `pakaiAurora`. Di HP
   panel menyusut jadi pita ramping; aurora WebGL juga dimatikan karena
   `pakaiAurora` menolak layar di bawah 900 px.
   ─────────────────────────────────────────────────────────────────────────── */
import { useState } from 'react';
import { Link } from 'react-router-dom';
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
            colorStops={['#8fc0ff', '#2a6fdb', '#0a2350']}
            amplitude={1.15}
            blend={0.6}
            speed={0.45}
            height={0.7}
            glow={0.9}
            brightness={1.1}
            layers={2}
            direction="top"
            mouseInteraction={false}
            intro={false}
            opacity={0.85}
          />
        </div>
      )}
      <div className="pm-panel__scrim" aria-hidden="true" />

      {/* Kepala: badge biru padat + wordmark dua warna, bentuk yang sama dengan
          navigasi landing. Klik menuju beranda, karena halaman ini sering
          dibuka langsung dari bookmark tanpa jalan pulang. */}
      <div className="pm-panel__atas">
        <Link
          to="/"
          className="pm-panel__tautan"
          aria-label="BansosHub — kembali ke beranda"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 'inherit' }}
        >
          <span className="pm-panel__mark">
            <Ikon nama="hub" isi ukuran={22} warna="#ffffff" />
          </span>
          <span>
            <span className="pm-panel__nama">
              BANSOS<span>HUB</span>
            </span>
            <span className="pm-panel__peran">{peran}</span>
          </span>
        </Link>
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
