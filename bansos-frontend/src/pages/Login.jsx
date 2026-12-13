import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import PanelMerek from '../components/PanelMerek';
import Ikon from '../components/Ikon';
import './auth.css';

const API =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

/* Daftar fakta di panel merek. Setiap butir menjelaskan cara kerja sistem yang
   benar-benar ada; tidak ada angka atau klaim yang dikarang. */
const FAKTA = [
  { ikon: 'calculate', teks: 'Prioritas dihitung dengan metode SAW dari 10 kriteria.' },
  { ikon: 'fact_check', teks: 'Setiap jawaban diperiksa Ketua RT sebelum disetujui.' },
  { ikon: 'forum', teks: 'Status pengajuan bisa dipantau, dan Anda bisa berdiskusi dengan RT.' },
];

const PERAN = [
  { label: 'Admin', ikon: 'admin_panel_settings' },
  { label: 'Ketua RW', ikon: 'account_balance' },
  { label: 'Ketua RT', ikon: 'home_work' },
  { label: 'Warga', ikon: 'person' },
];

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      try {
        const u = JSON.parse(userStr);
        const routes = { admin: '/dashboard', rt: '/rt', rw: '/rw', warga: '/warga' };
        navigate(routes[u.role] || '/warga', { replace: true });
      } catch {
        localStorage.clear();
      }
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API}/login`, form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      const routes = { admin: '/dashboard', rt: '/rt', rw: '/rw', warga: '/warga' };
      navigate(routes[res.data.user.role] || '/warga');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Username atau password tidak sesuai. Periksa kembali.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-grid">
      <PanelMerek
        judul={
          <>
            <span>Ajukan bansos</span>
            <span>dari rumah.</span>
          </>
        }
        lede="Isi kuesioner dengan mudah dari HP atau browser komputer, lalu pantau hasilnya. Tidak perlu bolak-balik menanyakan status ke Ketua RT."
        fakta={FAKTA}
        peran="Masuk"
        kaki={
          <>
            &copy; {new Date().getFullYear()} BansosHub &middot; RW 08, Depok
          </>
        }
      />

      <section className="auth-panel" aria-label="Formulir masuk">
        <div className="auth-panel__dalam">
          {/* Jalan kembali ke landing page — halaman masuk bisa dibuka langsung
              dari bookmark/link, jadi butuh jalan pulang tanpa tombol browser. */}
          <div className="auth-atas">
            <Link to="/" className="auth-kembali">
              <Ikon nama="arrow_back" ukuran={16} /> Beranda
            </Link>
            <span className="auth-lencana">
              <Ikon nama="lock" ukuran={13} /> Ruang warga
            </span>
          </div>

          <h1 className="auth-judul">Masuk ke akun Anda</h1>
          <p className="auth-lede">
            Pakai username dan kata sandi yang Anda buat saat mendaftar. Setelah masuk, Anda
            langsung dibawa ke halaman sesuai peran.
          </p>

          {error && (
            <div className="auth-galat" role="alert">
              <Ikon nama="error" isi ukuran={18} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleLogin}>
            <div>
              <label className="bh-label" htmlFor="lg-username">
                Username
              </label>
              <div className="auth-isian">
                <Ikon nama="person" ukuran={18} />
                <input
                  id="lg-username"
                  className="auth-isian__input"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Masukkan username Anda"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="bh-label" htmlFor="lg-sandi">
                Kata Sandi
              </label>
              <div className="auth-isian auth-isian--tombol">
                <Ikon nama="lock" ukuran={18} />
                <input
                  id="lg-sandi"
                  className="auth-isian__input"
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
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

            <button
              type="submit"
              className="bh-btn bh-btn--primary auth-kirim"
              disabled={loading}
              aria-busy={loading}
            >
              <Ikon nama={loading ? 'hourglass_empty' : 'login'} ukuran={17} />
              {loading ? 'Memeriksa…' : 'Masuk'}
            </button>

            {/* Bantuan untuk warga yang belum terbiasa memakai aplikasi */}
            <p className="auth-bantuan">
              <Ikon nama="help" ukuran={15} />
              <span>
                Lupa kata sandi? Hubungi Ketua RT di wilayah Anda — beliau bisa mengatur ulang
                kata sandi Anda.
              </span>
            </p>
          </form>

          <div className="auth-pisah">ATAU</div>

          <Link to="/register" className="auth-tautan">
            <Ikon nama="person_add" ukuran={17} />
            Belum punya akun? Daftar di sini
          </Link>

          <div className="auth-catatan">
            <div className="auth-catatan__judul">Akses per peran</div>
            <div className="auth-catatan__isi">
              {PERAN.map((p) => (
                <span className="auth-catatan__butir" key={p.label}>
                  <Ikon nama={p.ikon} isi ukuran={15} />
                  {p.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
