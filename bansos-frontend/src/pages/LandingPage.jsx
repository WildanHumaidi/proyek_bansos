import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { API, getUser } from '../lib/api';
import Aurora from '../components/Aurora';
import CountUp from '../components/CountUp';
import { pakaiAurora } from '../components/pakaiAurora';
import LangitHidup from '../components/LangitHidup';
import { IconArrow, IconLogin, IconUserPlus } from '../landing/Icons';
import { GambarFormulir, GambarTimbangan, GambarLiniMasa } from '../landing/gambar-kartu';
import {
  GaleriDaftarIsi,
  GaleriVerifikasi,
  GaleriHitungSaw,
  GaleriPeringkat,
  GaleriSetelahDisetujui,
} from '../landing/gambar-galeri';
import '../landing/kampung.css';
import '../landing/kartu.css';

/* ─── Landing: kampung yang hidup ───────────────────────────────────────────
   Arah desain: VISUAL DULU.

   Tiga lapisan ilustrasi kampung bergerak dengan laju berbeda saat kursor
   bergerak dan saat halaman digulir; satu aurora WebGL di belakang judul; angka
   besar menghitung naik saat masuk layar; satu pita bergeser sendiri.

   Teks dijaga sesedikit mungkin — total di halaman ini sekitar 95 kata,
   dibanding lebih dari 700 di versi sebelumnya. Kalau satu kalimat bisa
   dihapus tanpa membuat halaman membingungkan, kalimat itu dihapus.

   Warna dan logo TIDAK berubah.
   ─────────────────────────────────────────────────────────────────────────── */

/* Setiap butir di sini harus benar terhadap sistem, bukan sekadar enak dibaca.
   Sumber: KriteriaSeeder (10 kriteria, bobot 10 semua) dan SawCalculator
   (hanya pengajuan berstatus disetujui yang dihitung). */
const PITA = [
  '10 kriteria, bobot sama untuk semua warga',
  'Tiap kriteria 4 tingkat jawaban',
  'Peringkat dihitung dengan metode SAW',
  'Hanya pengajuan yang disetujui RT yang dihitung',
  'Bisa diisi dari HP maupun browser komputer',
  'Gratis',
];

/* Galeri: lima adegan yang persis mengikuti alur sistem — dari warga mengisi
   kuesioner sampai pengajuan diputuskan. Setiap judul harus benar terhadap
   sistem, bukan sekadar enak dibaca.

   Adegan terakhir sengaja berhenti di "disetujui", bukan "dana diterima":
   pengajuan hanya punya tiga status (menunggu, disetujui, ditolak) dan
   pencairan di luar sistem ini. Setelah diputuskan pun warga masih punya
   diskusi dengan RT dan panel pengaduan. */
const GALERI = [
  { id: 'daftar', judul: 'Daftar, lalu isi 10 kriteria', Gambar: GaleriDaftarIsi },
  { id: 'verifikasi', judul: 'Diperiksa Ketua RT', Gambar: GaleriVerifikasi },
  { id: 'saw', judul: 'Dihitung dengan metode SAW', Gambar: GaleriHitungSaw },
  { id: 'peringkat', judul: 'Keputusan & peringkat', Gambar: GaleriPeringkat },
  { id: 'setelah', judul: 'Disetujui, tetap bisa mengadu', Gambar: GaleriSetelahDisetujui },
];

/* Tiga kartu ini menjawab tiga hal yang benar-benar dilakukan sistem:
   1. kuesioner 10 kriteria diisi warga sendiri;
   2. semua warga dinilai dengan kriteria & bobot yang sama — nilainya tentu
      berbeda, itu justru inti penilaian;
   3. hasil dihitung setelah RT menyetujui, lalu bisa dipantau. */
const KARTU = [
  {
    Gambar: GambarFormulir,
    judul: 'Isi 10 kriteria',
    isi: 'Empat pilihan jawaban tiap kriteria, tinggal pilih dan kirim.',
  },
  {
    Gambar: GambarTimbangan,
    judul: 'Bobot sama, nilai beda',
    isi: 'Semua warga ditimbang dengan kriteria dan bobot yang sama. Nilainya mengikuti jawaban masing-masing.',
  },
  {
    Gambar: GambarLiniMasa,
    judul: 'Hitung setelah disetujui',
    isi: 'Ketua RT memeriksa dulu. Yang disetujui baru masuk peringkat SAW.',
  },
];

/* ─── Kriteria: DITARIK DARI API, bukan disalin ──────────────────────────────
   Daftar kriteria hidup di database dan bisa diubah admin lewat menu Kelola
   Kriteria. Menyalinnya ke sini berarti halaman publik akan berbohong begitu
   ada perubahan — perlahan, tanpa ada yang sadar. Jadi halaman ini membaca
   `GET /api/kriteria-publik` (publik, tanpa token) yang hanya membuka nama,
   bobot, dan jumlah pilihan.

   Arah penilaian (benefit/cost) tetap tidak pernah dikirim ke publik: kalau
   warga tahu kriteria mana yang makin besar makin menguntungkan, jawabannya
   bisa diatur supaya skornya maksimal.

   Bila API tidak terjangkau, daftar dibiarkan kosong dan bagiannya
   disembunyikan — lebih baik tidak menampilkan apa pun daripada menampilkan
   daftar basi yang tidak lagi cocok dengan sistem. */

const FAQ = [
  {
    q: 'Perlu datang ke Ketua RT?',
    a: 'Tidak. Kuesioner bisa diisi dari HP atau browser komputer. Kalau kesulitan, Ketua RT bisa membantu mengisi.',
  },
  {
    q: 'Datanya aman?',
    a: 'Hanya Ketua RT, Ketua RW, dan Admin wilayah Anda yang bisa melihatnya.',
  },
  {
    q: 'Berapa lama?',
    a: 'Setelah dikirim, Ketua RT memeriksa. Status berubah di akun Anda.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const user = getUser();
  const heroRef = useRef(null);
  const [padat, setPadat] = useState(false);
  const [aurora] = useState(pakaiAurora);
  /* Kriteria dari server. `null` = belum dimuat, `[]` = gagal/kosong (bagian
     disembunyikan). */
  const [kriteria, setKriteria] = useState(null);
  const [metaKriteria, setMetaKriteria] = useState(null);

  /* Tarik daftar kriteria sekali saat halaman dibuka. Sengaja tanpa state
     "memuat" yang berkedip: bagian ini ada di bawah lipatan, jadi pengguna
     hampir tidak pernah melihatnya dalam keadaan kosong. */
  useEffect(() => {
    let batal = false;
    const ambil = async () => {
      try {
        const r = await fetch(`${API}/kriteria-publik`, {
          headers: { Accept: 'application/json' },
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = await r.json();
        if (batal) return;
        setKriteria(Array.isArray(j?.data) ? j.data : []);
        setMetaKriteria(j?.meta || null);
      } catch {
        // Gagal: jangan tampilkan daftar kosong yang menyesatkan, sembunyikan
        // bagiannya (lihat render di bawah).
        if (!batal) setKriteria([]);
      }
    };
    ambil();
    return () => {
      batal = true;
    };
  }, []);

  /* Navigasi mengambang baru memakai latar setelah hero terlewati. */
  useEffect(() => {
    const onScroll = () => setPadat(window.scrollY > window.innerHeight * 0.4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Parallax: satu pendengar untuk kursor dan scroll, dibaca lewat
     requestAnimationFrame supaya gerakan mouse tidak memicu layout tiap saat.
     Lapisan depan bergerak paling jauh; lapisan belakang paling sedikit. */
  useEffect(() => {
    const root = heroRef.current;
    if (!root) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const lapis = [...root.querySelectorAll('[data-lp-lapis]')];
    if (!lapis.length) return undefined;

    let kx = 0;
    let ky = 0;
    let sy = 0;
    let raf = 0;
    let hidup = true;

    const terapkan = () => {
      lapis.forEach((el) => {
        const d = Number(el.dataset.lpLapis) || 0;
        const x = (kx * d * 14).toFixed(2);
        const y = (ky * d * 8 - sy * d * 0.16).toFixed(2);
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
      raf = 0;
    };

    const jadwalkan = () => {
      if (!raf && hidup) raf = requestAnimationFrame(terapkan);
    };

    const onMove = (e) => {
      const r = root.getBoundingClientRect();
      kx = (e.clientX - r.left) / r.width - 0.5;
      ky = (e.clientY - r.top) / r.height - 0.5;
      jadwalkan();
    };

    const onScroll = () => {
      sy = Math.min(window.scrollY, window.innerHeight);
      jadwalkan();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      hidup = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  /* Reveal: sekali per elemen, bukan animasi berulang tiap bagian. */
  useEffect(() => {
    const nodes = document.querySelectorAll('[data-lp-muncul]');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('is-muncul'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-muncul');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  /* Sudah login? Langsung ke dashboard sesuai peran. */
  if (user) {
    const routes = { admin: '/dashboard', rt: '/rt', rw: '/rw', warga: '/warga' };
    return <Navigate to={routes[user.role] || '/warga'} replace />;
  }

  const goLogin = () => navigate('/login');
  const goRegister = () => navigate('/register');
  const keAtas = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div className="ld-page">
      {/* ── NAV: mengambang, transparan di atas ilustrasi ── */}
      <header className={`lp-nav${padat ? ' lp-nav--padat' : ''} no-print`}>
        <div className="lp-wrap lp-nav__isi">
          <button className="lp-logo" onClick={keAtas} type="button">
            <span className="lp-logo__mark" aria-hidden="true">
              <span className="material-symbols-outlined">hub</span>
            </span>
            <span>
              <span className="lp-logo__nama">
                BANSOS<span>HUB</span>
              </span>
              <span className="lp-logo__sub">Sistem Terpadu</span>
            </span>
          </button>

          <div className="lp-nav__aksi">
            <button className="lp-btn lp-btn--polos" onClick={goLogin} type="button">
              <IconLogin width="16" height="16" /> Masuk
            </button>
            <button className="lp-btn lp-btn--utama" onClick={goRegister} type="button">
              Daftar
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO: satu layar penuh ilustrasi berlapis ──
          Gambar-gambar ini dekorasi murni: teks di atasnya sudah menyampaikan
          isi, jadi alt dikosongkan. */}
      <section className="lp-hero" ref={heroRef} id="atas">
        {aurora && (
          <div className="lp-hero__aurora" aria-hidden="true">
            <Aurora
              colorStops={['#ffffff', '#cfe0f7', '#0b3fa8']}
              amplitude={0.9}
              blend={0.7}
              speed={0.35}
              height={0.85}
              glow={1}
              brightness={1.1}
              layers={2}
              direction="top"
              mouseInteraction={false}
              intro={false}
              opacity={0.75}
            />
          </div>
        )}

        <img
          className="lp-hero__lapis lp-hero__lapis--belakang"
          src="/sc/hero-back-day.svg"
          alt=""
          width="1600"
          height="900"
          decoding="async"
          fetchPriority="high"
          data-lp-lapis="1"
        />
        <img
          className="lp-hero__lapis lp-hero__lapis--tengah"
          src="/sc/hero-mid-day.svg"
          alt=""
          width="1600"
          height="900"
          decoding="async"
          data-lp-lapis="2.1"
        />
        <div className="lp-hero__kabut" aria-hidden="true" />
        <img
          className="lp-hero__lapis lp-hero__lapis--depan"
          src="/sc/hero-front-day.svg"
          alt=""
          width="1600"
          height="900"
          decoding="async"
          data-lp-lapis="3.4"
        />

        <LangitHidup refLangit={heroRef} />

        <div className="lp-wrap lp-hero__isi">
          <h1 className="lp-hero__judul">
            Ajukan bansos{' '}
            <br />
            dari rumah.
          </h1>
          <p className="lp-hero__sub">
            Isi kuesioner dengan mudah, dari HP atau browser komputer, lalu
            pantau hasilnya. Tidak perlu bolak-balik menanyakan status ke Ketua
            RT.
          </p>
          <div className="lp-hero__aksi">
            <button
              className="lp-btn lp-btn--utama lp-btn--besar"
              onClick={goRegister}
              type="button"
            >
              <IconUserPlus width="18" height="18" /> Daftar sekarang
            </button>
            <button className="lp-btn lp-btn--garis lp-btn--besar" onClick={goLogin} type="button">
              Saya sudah punya akun
            </button>
          </div>
        </div>
      </section>

      {/* ── ANGKA: menghitung naik saat masuk layar ── */}
      <section className="lp-angka">
        <div className="lp-wrap lp-angka__isi">
          <div className="lp-angka__item" data-lp-muncul>
            <span className="lp-angka__nilai">
              <CountUp to={10} duration={1.8} />
            </span>
            <span className="lp-angka__label">Kriteria penilaian</span>
          </div>
          <div className="lp-angka__item" data-lp-muncul style={{ transitionDelay: '90ms' }}>
            <span className="lp-angka__nilai">
              <CountUp to={4} duration={1.5} delay={0.25} />
            </span>
            <span className="lp-angka__label">Peran pengguna</span>
          </div>
          <div className="lp-angka__item" data-lp-muncul style={{ transitionDelay: '180ms' }}>
            <span className="lp-angka__nilai">
              <CountUp to={100} duration={2} delay={0.4} suffix="%" />
            </span>
            <span className="lp-angka__label">Kriteria sama untuk semua</span>
          </div>
        </div>
      </section>

      {/* ── PITA: satu-satunya elemen yang terus bergerak sendiri ──
          aria-hidden: isinya mengulang pesan yang sudah ada di teks lain, dan
          pembaca layar tidak perlu mendengarnya dua kali. */}
      <div className="lp-pita" aria-hidden="true">
        <div className="lp-pita__trek">
          {[...PITA, ...PITA].map((t, i) => (
            <span className="lp-pita__item" key={`${t}-${i}`}>
              <span className="lp-pita__titik" />
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* ── TIGA KARTU: gambar besar, teks 2–3 kata ── */}
      <section className="lp-ritme">
        <div className="lp-wrap lp-ritme__isi">
          {KARTU.map((k, i) => (
            <article
              className="lp-kartu"
              key={k.judul}
              data-lp-muncul
              style={{ transitionDelay: `${i * 90}ms` }}
            >
              <div className="lp-kartu__gambar" aria-hidden="true">
                <k.Gambar />
              </div>
              <div className="lp-kartu__teks">
                <h2 className="lp-kartu__judul">{k.judul}</h2>
                <p className="lp-kartu__isi">{k.isi}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── KRITERIA: yang benar-benar dipakai sistem ──
          Daftar ini sengaja hadir sebagai teks biasa, bukan gambar: ia rujukan,
          bukan hiasan. Warga berhak tahu persis apa yang dinilai. */}
      {kriteria && kriteria.length > 0 && (
        <section className="lp-krit" aria-labelledby="judul-kriteria">
          <div className="lp-wrap">
            <h2 className="lp-krit__judul" id="judul-kriteria">
              Yang dinilai dari pengajuan Anda
            </h2>
            <p className="lp-krit__ket">
              {/* Kalimatnya mengikuti data, bukan dihardcode: kalau admin nanti
                  mengubah bobot sehingga tidak lagi seragam, halaman ini tidak
                  berbohong. */}
              {metaKriteria?.bobot_seragam
                ? `${kriteria.length} kriteria, semuanya berbobot sama. Tiap kriteria punya empat tingkat jawaban.`
                : `${kriteria.length} kriteria dengan bobot berbeda. Tiap kriteria punya beberapa tingkat jawaban.`}
            </p>
            <ol className="lp-krit__daftar">
              {kriteria.map((k, i) => (
                <li key={k.id ?? k.nama}>
                  <span className="lp-krit__no" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="lp-krit__nama">
                    {k.nama}
                    {/* Bobot hanya dicetak bila memang tidak seragam; kalau semua
                        sama, "bobot seragam" di atas sudah cukup dan angka 10
                        sepuluh kali hanya menambah derau. */}
                    {metaKriteria && !metaKriteria.bobot_seragam && (
                      <span className="lp-krit__bobot"> · bobot {k.bobot}</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ── GALERI: lima adegan yang mengikuti alur sistem ──
          aria-label memberi tahu pembaca layar bahwa ini deretan gambar; tiap
          bingkai membawa keterangan sendiri. */}
      <section className="lp-galeri" aria-label="Alur layanan, dari pengisian kuesioner sampai keputusan">
        <div className="lp-wrap lp-galeri__kepala">
          <h2 className="lp-galeri__judul">Dari kuesioner ke keputusan</h2>
        </div>
        <div className="lp-galeri__trek">
          {[...GALERI, ...GALERI].map((g, i) => (
            <figure className="lp-bingkai" key={`${g.id}-${i}`}>
              <g.Gambar />
              <figcaption className="lp-bingkai__label">{g.judul}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── PENUTUP: aurora besar, satu ajakan ── */}
      {/* Penutup memakai gradien statis, bukan Aurora WebGL kedua.
          Dua canvas shader sekaligus memakan GPU sepanjang halaman digulir,
          dan di sini aurora hanya latar gelap — nilainya tidak sebanding
          biayanya. Satu canvas (di hero) sudah memberi kesan hidup. */}
      <section className="lp-tutup">
        <div className="lp-tutup__aurora" aria-hidden="true" />
        <div className="lp-wrap lp-tutup__isi">
          <h2 className="lp-tutup__judul">Lima menit. Itu saja.</h2>
          <p className="lp-tutup__isi2">Siapkan KTP untuk mengisi nama, alamat, dan RT.</p>
          <button className="lp-btn lp-btn--utama lp-btn--besar" onClick={goRegister} type="button">
            Mulai daftar <IconArrow width="17" height="17" />
          </button>
        </div>
      </section>

      {/* ── FAQ: tiga baris ── */}
      <section className="lp-faq">
        <div className="lp-wrap">
          <h2 className="lp-faq__judul">Kalau masih ragu</h2>
          <div className="lp-faq__daftar">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <div className="lp-faq__jawab">{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="lp-kaki">
        <div className="lp-wrap lp-kaki__isi">
          <span>BansosHub · RW 08, Depok</span>
          <button onClick={goLogin} type="button">
            Masuk ke akun Anda
          </button>
        </div>
      </footer>
    </div>
  );
}
