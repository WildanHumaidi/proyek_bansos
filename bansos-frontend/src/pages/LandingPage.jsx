import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getUser } from '../lib/api';
import { IconArrow, IconInfo, IconLogin, IconUserPlus } from '../landing/Icons';
import '../landing/surat.css';

/* ─── Surat Edaran Ber-Kop ──────────────────────────────────────────────────
   Landing page dibentuk sebagai surat edaran pengurus RW, bukan halaman jualan.
   Alasannya bukan gaya: surat edaran adalah bentuk yang memang sudah dipakai
   untuk menyampaikan keputusan bansos di lingkungan ini, jadi ia membawa
   kewibawaan tanpa perlu menjual apa pun.

   Yang TIDAK berubah: logo (kotak ikon + wordmark BANSOS/HUB + subjudul) dan
   palet (navy #0b1220, aksen #0b3fa8, kertas putih, kanvas biru pucat).

   Semua fakta di halaman ini berasal dari sistem atau dari alur yang benar-benar
   dijalani warga. Tidak ada angka karangan, tidak ada testimoni. Arah penilaian
   benefit/cost tetap tidak ditampilkan ke publik: kalau warga tahu kriteria mana
   yang makin besar makin untung, jawabannya bisa diatur supaya skornya maksimal.
   ─────────────────────────────────────────────────────────────────────────── */

const KRITERIA = [
  'Jumlah KK dalam satu rumah',
  'Jumlah anggota keluarga dalam satu rumah',
  'Pendidikan kepala keluarga',
  'Jumlah anggota keluarga masih sekolah',
  'Pengeluaran satu jiwa per bulan',
  'Penghasilan satu jiwa per bulan',
  'Status kepemilikan rumah',
  'Sumber air bersih',
  'Penerangan rumah',
  'Transportasi yang digunakan',
];

const ALUR = [
  {
    t: 'Daftar dan isi data diri',
    d: 'Nama, alamat, dan RT sesuai KTP. Pendaftaran gratis, dan Ketua RT bisa membantu kalau kesulitan memakai HP.',
  },
  {
    t: 'Jawab sepuluh pertanyaan',
    d: 'Soal kondisi rumah tangga sehari-hari: anggota keluarga, pendidikan, penghasilan, pengeluaran, rumah, air, listrik, dan transportasi.',
  },
  {
    t: 'Ketua RT memeriksa',
    d: 'RT memverifikasi jawaban Anda di wilayahnya. Setelah disetujui, sistem menghitung prioritas dengan metode SAW.',
  },
];

const SYARAT = [
  'Berdomisili di wilayah RW 08, Depok.',
  'Belum punya akun di BansosHub.',
  'Mengisi data sesuai KTP dan kondisi rumah tangga sebenarnya.',
];

const FAQS = [
  {
    q: 'Apakah data saya aman?',
    a: 'Data hanya dipakai untuk penilaian bantuan sosial. Yang bisa melihat hanya petugas berwenang di wilayah Anda: Ketua RT, Ketua RW, dan Admin.',
  },
  {
    q: 'Berapa lama prosesnya?',
    a: 'Setelah kuesioner dikirim, Ketua RT memverifikasi. Anda bisa memantau statusnya kapan saja dari akun Anda tanpa perlu bertanya berulang kali.',
  },
  {
    q: 'Saya butuh bantuan mengisi form, bagaimana?',
    a: 'Hubungi Ketua RT di wilayah Anda. Petugas bisa membantu pendaftaran dan pengisian kuesioner.',
  },
  {
    q: 'Bagaimana kalau lupa kata sandi?',
    a: 'Minta bantuan Ketua RT. Beliau dapat mengatur ulang kata sandi akun Anda.',
  },
  {
    q: 'Apakah saya harus punya HP sendiri?',
    a: 'Tidak wajib. Kalau tidak punya HP atau kesulitan memakainya, Ketua RT bisa menginput data Anda langsung dari dashboard RT.',
  },
];

/* Logo (TETAP): kotak ikon `hub` + wordmark BANSOS/HUB + subjudul. Dipakai dua
   kali di halaman ini — di bilah dan di kop — jadi ditulis sekali di sini. */
function Logo() {
  return (
    <>
      <span className="lt-logo__mark" aria-hidden="true">
        <span className="material-symbols-outlined">hub</span>
      </span>
      <span>
        <span className="lt-logo__name">
          BANSOS<span>HUB</span>
        </span>
        <span className="lt-logo__sub">Sistem Terpadu</span>
      </span>
    </>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const user = getUser();
  const [ringkasTerbuka, setRingkasTerbuka] = useState(false);

  /* Sudah login? Langsung ke dashboard sesuai peran. */
  if (user) {
    const routes = { admin: '/dashboard', rt: '/rt', rw: '/rw', warga: '/warga' };
    return <Navigate to={routes[user.role] || '/warga'} replace />;
  }

  const goLogin = () => navigate('/login');
  const goRegister = () => navigate('/register');
  const keBagian = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="ld-page">
      {/* ── BILAH ──
          Bukan header mengambang di atas gambar: bilah tipis di atas meja, di
          luar lembar surat, tempat nama bagian dan jalan masuk. */}
      <div className="lt-bilah">
        <div className="lt-wrap lt-bilah__isi">
          <button className="lt-logo" onClick={() => keBagian('atas')} type="button">
            <Logo />
          </button>

          <div className="lt-bilah__nav">
            <button className="lt-bilah__tautan" onClick={() => keBagian('kriteria')} type="button">
              Kriteria
            </button>
            <button className="lt-bilah__tautan" onClick={() => keBagian('alur')} type="button">
              Alur
            </button>
            <button className="lt-bilah__tautan" onClick={() => keBagian('tanya')} type="button">
              Tanya jawab
            </button>
            <button className="lt-bilah__masuk" onClick={goLogin} type="button">
              <IconLogin width="16" height="16" /> Masuk
            </button>
          </div>
        </div>
      </div>

      {/* ── LEMBAR SURAT ── */}
      <main className="lt-sheet" id="atas">
        {/* Kop: logo (tetap) + identitas wilayah + garis ganda. */}
        <header className="lt-kop">
          <div className="lt-kop__baris">
            <span className="lt-logo" aria-label="BansosHub">
              <Logo />
            </span>
          </div>

          <div className="lt-kop__garis" aria-hidden="true" />

          <div className="lt-kop__identitas">
            <span>Pengurus RW 08</span>
            <span>Kelurahan Meruyung</span>
            <span>Kota Depok</span>
          </div>
        </header>

        {/* Kepala surat. Nomor dan perihal bukan hiasan: keduanya menyatakan
            dokumen apa yang sedang dibaca, dan di mana mencarinya lagi. */}
        <div className="lt-kepala">
          <h1 className="lt-kepala__judul">Surat Edaran</h1>
          <p className="lt-kepala__nomor">Nomor 01/SE-RW08/BANSOS/2026</p>

          <dl className="lt-perihal">
            <dt>Perihal</dt>
            <dd>Pendaftaran penerima bantuan sosial secara mandiri</dd>
            <dt>Kepada</dt>
            <dd>Seluruh warga RW 08, Kelurahan Meruyung</dd>
          </dl>
        </div>

        {/* Batang tubuh surat. */}
        <div className="lt-batang">
          {/* Salam dan tanggal: konvensi surat yang membuat dokumen ini terbaca
              sebagai surat, bukan sebagai halaman web bergaya dokumen. */}
          <p className="lt-para lt-tanggal">Depok, 1 Januari 2026</p>
          <p className="lt-para lt-salam">Dengan hormat,</p>

          <p className="lt-para lt-para--pembuka">
            Mulai tahun ini, pendaftaran bantuan sosial tidak lagi dilakukan dengan datang ke rumah
            Ketua RT. Warga mendaftar sendiri dari HP, mengisi kuesioner kondisi rumah tangga, lalu
            memantau statusnya kapan saja. Sepuluh kriteria yang sama dipakai untuk semua warga, dan
            peringkatnya dihitung sistem dengan metode SAW.
          </p>

          <div className="lt-aksi">
            <button className="lt-btn lt-btn--utama" onClick={goRegister} type="button">
              <IconUserPlus width="18" height="18" /> Daftar sebagai warga
            </button>
            <button className="lt-btn lt-btn--garis" onClick={goLogin} type="button">
              Saya sudah punya akun
            </button>
          </div>

          <p className="lt-catatan">
            <IconInfo width="16" height="16" style={{ flexShrink: 0, marginTop: 3 }} />
            Gratis. Kalau kesulitan memakai HP, Ketua RT bisa membantu mengisi.
          </p>

          {/* ── Bagian 1: syarat ── */}
          <section className="lt-bagian" id="syarat">
            <h2 className="lt-bagian__judul">
              <span className="lt-bagian__no">1.</span> Siapa yang bisa mendaftar
            </h2>
            <ol className="lt-krit" style={{ maxWidth: '40rem' }}>
              {SYARAT.map((s) => (
                <li key={s}>
                  <span className="lt-krit__no" aria-hidden="true" />
                  <span className="lt-krit__nama">{s}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* ── Bagian 2: alur ── */}
          <section className="lt-bagian" id="alur">
            <h2 className="lt-bagian__judul">
              <span className="lt-bagian__no">2.</span> Tiga langkah setelah mendaftar
            </h2>
            <ol className="lt-alur">
              {ALUR.map((a) => (
                <li key={a.t}>
                  <span>
                    <span className="lt-alur__judul">{a.t}</span>
                    <p className="lt-alur__isi">{a.d}</p>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* ── Bagian 3: kriteria ── */}
          <section className="lt-bagian" id="kriteria">
            <h2 className="lt-bagian__judul">
              <span className="lt-bagian__no">3.</span> Kriteria penilaian
            </h2>
            <p className="lt-para" style={{ marginBottom: '0.35rem' }}>
              Sepuluh kriteria berikut dipakai untuk semua warga, dengan bobot yang sama. Tidak ada
              penilaian berdasarkan kesan petugas, dan tidak ada yang bisa mengubah bobot untuk satu
              orang saja.
            </p>

            {/* Daftar panjang dilipat ke belakang <details>: pembaca yang hanya
                ingin mendaftar tidak perlu melewati sepuluh baris lebih dulu. */}
            <details
              className="lt-ringkas"
              open={ringkasTerbuka}
              onToggle={(e) => setRingkasTerbuka(e.currentTarget.open)}
            >
              <summary>
                <span>
                  Lihat kesepuluh kriteria
                  {!ringkasTerbuka && <span className="lt-ringkas__ket">(sekilas)</span>}
                </span>
              </summary>
              <div className="lt-ringkas__isi">
                <ol className="lt-krit" style={{ marginTop: 0 }}>
                  {KRITERIA.map((k) => (
                    <li key={k}>
                      <span className="lt-krit__no" aria-hidden="true" />
                      <span className="lt-krit__nama">{k}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          </section>

          {/* ── Bagian 4: peringatan yang jujur ── */}
          <section className="lt-bagian">
            <h2 className="lt-bagian__judul">
              <span className="lt-bagian__no">4.</span> Satu hal yang perlu diingat
            </h2>
            <p className="lt-para">
              Sistem membandingkan jawaban Anda dengan warga lain di wilayah yang sama. Jawaban yang
              dilebih-lebihkan tetap dibandingkan dengan tetangga sekitar, dan Ketua RT memeriksa
              kebenarannya sebelum disetujui. Isi sesuai kondisi sebenarnya.
            </p>
          </section>

          {/* ── Bagian 5: tanya jawab ── */}
          <section className="lt-bagian" id="tanya">
            <h2 className="lt-bagian__judul">
              <span className="lt-bagian__no">5.</span> Hal yang sering ditanyakan
            </h2>
            <div className="lt-faq">
              {FAQS.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <div className="lt-faq__isi">{f.a}</div>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* ── Kaki surat: tempat, jabatan, ruang tanda tangan, stempel ── */}
        <footer className="lt-kaki">
          <div>
            <p className="lt-ttd__tempat">Depok, 1 Januari 2026</p>
            <p className="lt-ttd__jabatan">Ketua RW 08</p>
            <div className="lt-ttd__garis" aria-hidden="true" />
            <p className="lt-ttd__nama">(nama dan tanda tangan)</p>
          </div>
          <div className="lt-stempel" aria-hidden="true">
            Pengurus
            <br />
            RW 08
            <br />
            Depok
          </div>
        </footer>

        <div className="lt-tembusan">
          <p className="lt-tembusan__judul">Tembusan</p>
          <ol>
            <li>Ketua RT 001 sampai RT 003</li>
            <li>Arsip pengurus RW 08</li>
          </ol>
        </div>

        {/* ── Penutup: ajakan terakhir, tetap di dalam lembar ── */}
        <section className="lt-pungkas">
          <h2 className="lt-pungkas__judul">Siap mendaftar sekarang?</h2>
          <p className="lt-pungkas__isi">
            Cukup lima menit. Siapkan KTP untuk mengisi nama, alamat, dan RT.
          </p>
          <button className="lt-btn lt-btn--utama" onClick={goRegister} type="button">
            Mulai daftar <IconArrow width="17" height="17" />
          </button>
        </section>
      </main>

      <div className="lt-wrap lt-kakihalaman">
        <span>
          BansosHub · RW 08, Depok — sistem pendukung keputusan penerima bantuan sosial dengan
          metode Simple Additive Weighting.
        </span>
        <button onClick={goLogin} type="button">
          Masuk ke akun Anda
        </button>
      </div>
    </div>
  );
}
