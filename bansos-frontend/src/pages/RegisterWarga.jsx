import { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import PanelMerek from '../components/PanelMerek';
import Ikon from '../components/Ikon';
import { rtKode } from '../lib/rt';
import './auth.css';

const API = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api';

/* Tiga langkah setelah mendaftar. Isinya sama dengan alur yang benar-benar
   dijalani warga — tidak ada langkah karangan. */
const LANGKAH = [
  { nomor: '01', judul: 'Lengkapi data akun', isi: 'Isi identitas dan kredensial masuk' },
  { nomor: '02', judul: 'Isi kuesioner', isi: 'Jawab 10 pertanyaan kelayakan' },
  { nomor: '03', judul: 'Proses verifikasi', isi: 'Ketua RT meninjau pengajuan Anda' },
];

export default function RegisterWarga() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    nama_lengkap: '',
    alamat: '',
    rt: '',
    password: '',
    password_confirmation: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleRegister = async (e) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (form.password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API}/register`, form);
      if (res.data.success) {
        setSuccess(true);
        setTimeout(() => navigate('/login'), 2500);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.username?.[0] ||
          'Pendaftaran gagal. Coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  /* ── Layar sukses ─────────────────────────────────────────────────────── */
  if (success) {
    return (
      <div className="auth-grid" style={{ gridTemplateColumns: '1fr' }}>
        <section
          className="auth-panel"
          aria-label="Pendaftaran berhasil"
          style={{ minHeight: '100dvh' }}
        >
          <div className="auth-panel__dalam" style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'var(--bh-ok-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto var(--bh-s-5)',
              }}
            >
              <Ikon nama="check_circle" isi ukuran={36} warna="var(--bh-ok)" />
            </div>
            <h1 className="auth-judul">Pendaftaran berhasil</h1>
            <p className="auth-lede">
              Akun Anda sudah dibuat. Sebentar lagi dialihkan ke halaman masuk.
            </p>
            {/* Penanda proses yang tidak bisa dibaca pembaca layar tidak perlu;
                teks di atas sudah menyampaikan hal yang sama. */}
            <div
              aria-hidden="true"
              style={{
                width: 30,
                height: 30,
                border: '3px solid var(--bh-line)',
                borderTopColor: 'var(--bh-accent)',
                borderRadius: '50%',
                margin: '0 auto',
                animation: 'auth-spin .8s linear infinite',
              }}
            />
            <style>{'@keyframes auth-spin { to { transform: rotate(360deg); } }'}</style>
          </div>
        </section>
      </div>
    );
  }

  /* ── Formulir ─────────────────────────────────────────────────────────── */
  return (
    <div className="auth-grid">
      <PanelMerek
        judul={
          <>
            <span>Daftar sekali,</span>
            <span>isi kuesioner</span>
            <span>kapan saja.</span>
          </>
        }
        lede="Akun ini untuk mengisi kuesioner kelayakan, memantau status pengajuan, dan berdiskusi langsung dengan Ketua RT wilayah Anda."
        peran="Daftar warga"
        fakta={LANGKAH.map((l) => ({ ikon: 'check_circle', teks: `${l.judul} — ${l.isi}` }))}
        kaki={
          <Link to="/login">
            <Ikon nama="arrow_back" ukuran={16} /> Sudah punya akun? Masuk
          </Link>
        }
      />

      <section className="auth-panel auth-long" aria-label="Formulir pendaftaran">
        <div className="auth-panel__dalam">
          <div className="auth-atas">
            <Link to="/" className="auth-kembali">
              <Ikon nama="arrow_back" ukuran={16} /> Beranda
            </Link>
            <span className="auth-lencana">
              <Ikon nama="how_to_reg" ukuran={13} /> Pendaftaran warga
            </span>
          </div>

          <h1 className="auth-judul">Buat akun warga</h1>
          <p className="auth-lede">
            Isi sesuai KTP dan kondisi rumah tangga sebenarnya. Gratis, dan akun langsung aktif
            setelah dikirim.
          </p>

          {error && (
            <div className="auth-galat" role="alert">
              <Ikon nama="error" isi ukuran={18} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleRegister}>
            {/* Nama — satu kolom penuh. Nama KTP panjang; kalau dipaksa dua
                kolom, teks terpotong di tengah. */}
            <div>
              <label className="bh-label" htmlFor="reg-nama">
                Nama Lengkap Sesuai KTP
              </label>
              <div className="auth-isian">
                <Ikon nama="badge" ukuran={18} />
                <input
                  id="reg-nama"
                  className="auth-isian__input"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Nama lengkap sesuai KTP"
                  value={form.nama_lengkap}
                  onChange={(e) => set('nama_lengkap', e.target.value)}
                />
              </div>
            </div>

            <div className="auth-baris">
              <div>
                <label className="bh-label" htmlFor="reg-username">
                  Username
                </label>
                <div className="auth-isian">
                  <Ikon nama="alternate_email" ukuran={18} />
                  <input
                    id="reg-username"
                    className="auth-isian__input"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="username_unik"
                    value={form.username}
                    onChange={(e) => set('username', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="bh-label" htmlFor="reg-rt">
                  Wilayah RT
                </label>
                <div className="auth-isian">
                  <Ikon nama="home_work" ukuran={18} />
                  <select
                    id="reg-rt"
                    className="auth-isian__input"
                    required
                    value={form.rt}
                    onChange={(e) => set('rt', e.target.value)}
                    style={{ appearance: 'none', cursor: 'pointer', paddingRight: 36 }}
                  >
                    <option value="" disabled>
                      Pilih RT
                    </option>
                    <option value={rtKode(1)}>RT 01</option>
                    <option value={rtKode(2)}>RT 02</option>
                    <option value={rtKode(3)}>RT 03</option>
                  </select>
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      right: 12,
                      left: 'auto',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: 18,
                      color: 'var(--bh-ink-4)',
                      pointerEvents: 'none',
                      lineHeight: 1,
                    }}
                  >
                    expand_more
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="bh-label" htmlFor="reg-alamat">
                Alamat Domisili
              </label>
              <textarea
                id="reg-alamat"
                className="auth-isian__input"
                required
                rows={3}
                placeholder="Jl. Nama Jalan No. 1, RT/RW, Kelurahan…"
                value={form.alamat}
                onChange={(e) => set('alamat', e.target.value)}
                style={{ resize: 'vertical', paddingLeft: 14, lineHeight: 1.5 }}
              />
            </div>

            <div className="auth-baris">
              <div>
                <label className="bh-label" htmlFor="reg-sandi">
                  Kata Sandi
                </label>
                <div className="auth-isian auth-isian--tombol">
                  <Ikon nama="lock" ukuran={18} />
                  <input
                    id="reg-sandi"
                    className="auth-isian__input"
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-isian__tombol"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showPw}
                  >
                    <Ikon nama={showPw ? 'visibility' : 'visibility_off'} ukuran={18} />
                  </button>
                </div>
              </div>

              <div>
                <label className="bh-label" htmlFor="reg-sandi2">
                  Ulangi Kata Sandi
                </label>
                <div className="auth-isian auth-isian--tombol">
                  <Ikon nama="lock_reset" ukuran={18} />
                  <input
                    id="reg-sandi2"
                    className="auth-isian__input"
                    type={showPw2 ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi"
                    value={form.password_confirmation}
                    onChange={(e) => set('password_confirmation', e.target.value)}
                    aria-invalid={
                      Boolean(form.password_confirmation) &&
                      form.password !== form.password_confirmation
                    }
                  />
                  <button
                    type="button"
                    className="auth-isian__tombol"
                    onClick={() => setShowPw2((v) => !v)}
                    aria-label={showPw2 ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showPw2}
                  >
                    <Ikon nama={showPw2 ? 'visibility' : 'visibility_off'} ukuran={18} />
                  </button>
                </div>
                {/* Pesan ketidakcocokan muncul saat pengguna masih mengetik,
                    jadi ia tidak perlu mengirim formulir untuk tahu. */}
                {form.password_confirmation && form.password !== form.password_confirmation && (
                  <p
                    style={{
                      fontSize: 12,
                      color: 'var(--bh-danger)',
                      marginTop: 5,
                      fontWeight: 600,
                    }}
                  >
                    Kata sandi tidak cocok.
                  </p>
                )}
              </div>
            </div>

            <div className="auth-galat auth-sukses" style={{ marginBottom: 0 }}>
              <Ikon nama="info" isi ukuran={16} />
              <span>
                Akun langsung aktif setelah dikirim. Masuk memakai username yang Anda buat, lalu
                isi kuesioner dari menu Kuesioner.
              </span>
            </div>

            <button
              type="submit"
              className="bh-btn bh-btn--primary auth-kirim"
              disabled={loading}
              aria-busy={loading}
            >
              <Ikon nama={loading ? 'hourglass_empty' : 'how_to_reg'} ukuran={17} />
              {loading ? 'Mengirim…' : 'Buat akun'}
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.8125rem', color: 'var(--bh-ink-3)' }}>
              Sudah punya akun?{' '}
              <Link to="/login" style={{ color: 'var(--bh-accent)', fontWeight: 700 }}>
                Masuk di sini
              </Link>
            </p>
            {/* Jalan keluar tanpa mendaftar. Tanpa tautan ini, satu-satunya cara
                meninggalkan halaman adalah menuju login, sehingga warga yang
                berubah pikiran terpaksa melihat formulir masuk yang tidak ia
                butuhkan. */}
            <p style={{ textAlign: 'center' }}>
              <Link
                to="/"
                style={{
                  color: 'var(--bh-ink-3)',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 44,
                  paddingInline: 8,
                  fontSize: '0.8125rem',
                }}
              >
                <Ikon nama="arrow_back" ukuran={16} /> Kembali ke beranda
              </Link>
            </p>
          </form>
        </div>
      </section>
    </div>
  );
}
