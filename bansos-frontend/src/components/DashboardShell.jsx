/* ─── Kerangka halaman bersama ────────────────────────────────────────────────
   Empat dashboard menulis ulang sidebar, header, dan area konten dengan lebar
   248/252 px, header 64 px, dan padding 28 px — semuanya sedikit berbeda satu
   sama lain. Komponen ini membuatnya satu.

   Yang TIDAK diubah: nama class lama (`rt-sidebar`, `admin-sidebar`, dsb).
   index.css punya media query yang mengubah sidebar jadi overlay dan header
   jadi 56 px di HP, ditulis terhadap class itu. Mengganti nama class berarti
   mematikan perilaku HP yang sudah teruji di layar 360 px hanya untuk
   kerapian internal. Class lama diteruskan lewat prop `legacyClass`.

   Pemakaian minimal:
     <DashboardShell nav={NAV} aktif={activeMenu} onPilih={setActiveMenu}
                     judul="Data Warga" aksi={<button .../>}>
       ...isi...
     </DashboardShell>
   ─────────────────────────────────────────────────────────────────────────── */
import { useEffect, useId, useRef } from 'react';
import './shell.css';

/** Ikon Material Symbols. Dipakai semua dashboard lewat satu komponen. */
export function Ikon({ nama, isi = false, ukuran = 20, warna, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined select-none ${className}`}
      aria-hidden="true"
      style={{
        fontSize: ukuran,
        fontVariationSettings: isi
          ? "'FILL' 1,'wght' 400,'GRAD' 0,'opsz' 24"
          : "'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 24",
        lineHeight: 1,
        color: warna,
      }}
    >
      {nama}
    </span>
  );
}

/**
 * Sidebar. Merek + identitas pengguna + navigasi + aksi akun.
 *
 * @param {Array<{id:string,label:string,icon:string,section?:string}>} nav
 * @param {string} aktif                 id menu yang sedang dibuka
 * @param {(id:string)=>void} pilih
 * @param {string} peran                 "Portal Ketua RT", "Admin Wilayah", …
 * @param {{nama:string, wilayah:string}} pengguna
 * @param {React.ReactNode} kaki         tombol ganti password / keluar
 */
function Sidebar({ nav, aktif, pilih, peran, pengguna, kaki, terbuka, onTutup, legacyClass }) {
  const idJudul = useId();
  const ref = useRef(null);

  /* Sidebar terbuka = fokus pindah ke dalamnya, dan Escape menutupnya. Tanpa
     ini pengguna keyboard yang menekan tombol menu di HP terjebak: sidebar
     menutupi layar tetapi fokus tetap di baliknya. */
  useEffect(() => {
    if (!terbuka) return undefined;
    const node = ref.current;
    const fokusPertama = node?.querySelector('button');
    fokusPertama?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') onTutup();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [terbuka, onTutup]);

  /* Kunci scroll halaman di belakang sidebar yang terbuka. Tanpa ini, di HP
     jari yang menggeser menu ikut menggeser konten di belakangnya. */
  useEffect(() => {
    if (!terbuka) return undefined;
    const sebelum = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = sebelum;
    };
  }, [terbuka]);

  const bagian = [];
  nav.forEach((n) => {
    const judulBagian = n.section || '';
    const terakhir = bagian[bagian.length - 1];
    if (!terakhir || terakhir.judul !== judulBagian) {
      bagian.push({ judul: judulBagian, butir: [n] });
    } else {
      terakhir.butir.push(n);
    }
  });

  return (
    <aside
      ref={ref}
      className={`no-print bh-side ${legacyClass || ''}`}
      data-open={terbuka ? 'true' : 'false'}
      aria-label={`Navigasi ${peran}`}
    >
      <div className="bh-side__brand">
        <div className="bh-side__mark" aria-hidden="true">
          <Ikon nama="hub" isi ukuran={20} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="bh-side__name">
            BANSOS<em>HUB</em>
          </div>
          <div className="bh-side__role">{peran}</div>
        </div>
      </div>

      <div className="bh-side__user">
        <div className="bh-side__avatar" aria-hidden="true">
          {(pengguna?.nama || '?').charAt(0).toUpperCase()}
        </div>
        <div className="bh-side__meta">
          <div className="bh-side__nama">{pengguna?.nama || 'Pengguna'}</div>
          <div className="bh-side__wilayah">{pengguna?.wilayah || '—'}</div>
        </div>
      </div>

      <nav className="bh-nav" id={idJudul} aria-label="Menu utama">
        {bagian.map((b) => (
          <div key={b.judul || 'utama'}>
            {b.judul && <div className="bh-nav__label">{b.judul}</div>}
            {b.butir.map((n) => {
              const ini = n.id === aktif;
              return (
                <button
                  key={n.id}
                  type="button"
                  className="bh-nav__item"
                  aria-current={ini ? 'page' : undefined}
                  onClick={() => {
                    pilih(n.id);
                    onTutup();
                  }}
                >
                  <Ikon nama={n.icon} isi={ini} ukuran={19} />
                  <span>{n.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {kaki && <div className="bh-side__foot">{kaki}</div>}
    </aside>
  );
}

/**
 * Kerangka satu dashboard.
 *
 * @param {React.ReactNode} nav      butir navigasi
 * @param {string} aktif
 * @param {Function} onPilih
 * @param {string} judul             judul halaman di header
 * @param {string} sub               baris kecil di bawah judul (opsional)
 * @param {React.ReactNode} konteks   informasi wilayah / jumlah data, di kanan judul
 * @param {React.ReactNode} aksi     tombol di kanan header
 * @param {React.ReactNode} navKaki  aksi akun di kaki sidebar
 * @param {React.ReactNode} children isi halaman
 * @param {string} legacyClass       class sidebar lama untuk media query
 * @param {string} legacyBurgerClass class burger lama untuk media query
 * @param {string} idMain            id <main> untuk target cetak
 */
export default function DashboardShell({
  nav,
  aktif,
  onPilih,
  judul,
  sub,
  konteks,
  aksi,
  navKaki,
  children,
  peran = 'Portal',
  pengguna = {},
  legacyClass = '',
  legacyBurgerClass = '',
  idMain,
  terbuka,
  onBuka,
  onTutup,
}) {
  const sidebarTerbuka = Boolean(terbuka);

  return (
    <div className="bh-shell">
      <Sidebar
        nav={nav}
        aktif={aktif}
        pilih={onPilih}
        peran={peran}
        pengguna={pengguna}
        kaki={navKaki}
        terbuka={sidebarTerbuka}
        onTutup={onTutup}
        legacyClass={legacyClass}
      />

      {sidebarTerbuka && (
        <button
          type="button"
          className="bh-scrim no-print"
          aria-label="Tutup menu"
          onClick={onTutup}
        />
      )}

      <div className="bh-main">
        <header className="no-print bh-head">
          <button
            type="button"
            className={`no-print bh-burger ${legacyBurgerClass}`}
            onClick={onBuka}
            aria-label="Buka menu"
            aria-expanded={sidebarTerbuka}
            style={{ display: 'none' }}
          >
            <Ikon nama="menu" ukuran={20} />
          </button>

          <div className="bh-head__title">
            <h1>{judul}</h1>
            {sub && <div className="bh-head__sub">{sub}</div>}
          </div>

          {/* Konteks wilayah & jumlah data. Disembunyikan di bawah 1100 px
              karena di lebar itu ruangnya habis oleh tombol aksi — informasi
              yang sama masih terbaca di kartu statistik halaman. */}
          {konteks && <div className="bh-head__konteks">{konteks}</div>}

          <div className="bh-head__actions">{aksi}</div>
        </header>

        <main id={idMain} className="bh-content">
          {children}
        </main>
      </div>
    </div>
  );
}

/* ── Kartu statistik ────────────────────────────────────────────────────────── */
export function KartuStat({ label, nilai, sub, ikon, onClick, aksen = false }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className="bh-stat"
      onClick={onClick}
      style={aksen ? { borderLeft: '3px solid var(--bh-accent)' } : undefined}
    >
      <div className="bh-stat__top">
        <span className="bh-stat__label">{label}</span>
        {ikon && (
          <span className="bh-stat__ikon" aria-hidden="true">
            <Ikon nama={ikon} isi ukuran={18} />
          </span>
        )}
      </div>
      <span className="bh-stat__value bh-num">{nilai}</span>
      {sub && <span className="bh-stat__sub">{sub}</span>}
    </Tag>
  );
}

/* ── Panel ──────────────────────────────────────────────────────────────────── */
export function Panel({ judul, aksi, children, className = '' }) {
  return (
    <section className={`bh-panel ${className}`}>
      {(judul || aksi) && (
        <div className="bh-panel__head">
          {judul && <h2 className="bh-panel__title">{judul}</h2>}
          {aksi && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{aksi}</div>}
        </div>
      )}
      <div className="bh-panel__body">{children}</div>
    </section>
  );
}

/* ── Keadaan kosong ─────────────────────────────────────────────────────────── */
export function Kosong({ ikon = 'inbox', judul, isi, aksi }) {
  return (
    <div className="bh-kosong">
      <Ikon nama={ikon} ukuran={40} warna="var(--bh-line-strong)" />
      {judul && <div className="bh-kosong__judul">{judul}</div>}
      {isi && <p className="bh-kosong__isi">{isi}</p>}
      {aksi && <div style={{ marginTop: 8 }}>{aksi}</div>}
    </div>
  );
}

/* ── Lencana status ─────────────────────────────────────────────────────────── */
export function Lencana({ jenis = 'muted', children }) {
  return <span className={`bh-badge bh-badge--${jenis}`}>{children}</span>;
}
