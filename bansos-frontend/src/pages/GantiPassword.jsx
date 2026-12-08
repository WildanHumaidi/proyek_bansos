import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api';

/* Halaman ini memakai token dari design.css, bukan warna sendiri. Sebelumnya
   ia punya 20 nilai warna hard-coded yang berbeda tipis dari halaman lain
   (#DBEAFE vs #dbeafe, #475569 vs #334155), sehingga kartu ini terlihat
   seperti aplikasi lain saat dibuka dari dashboard. */
const CSS = `
  .gp-page {
    min-height: 100dvh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--bh-s-7) var(--bh-s-5);
    background: var(--bh-canvas);
  }
  .gp-card {
    width: 100%;
    max-width: 460px;
    background: var(--bh-paper);
    border: 1px solid var(--bh-line);
    border-radius: var(--bh-r-card);
    padding: var(--bh-s-7) var(--bh-s-7) var(--bh-s-6);
    box-shadow: var(--bh-shadow-2);
  }
  .gp-brand { display: flex; align-items: center; gap: var(--bh-s-3); margin-bottom: var(--bh-s-6); }
  .gp-logo {
    width: 40px; height: 40px; border-radius: var(--bh-r-control); flex-shrink: 0;
    background: var(--bh-accent);
    display: flex; align-items: center; justify-content: center;
  }
  .gp-brand-name { font-size: 15px; font-weight: 800; letter-spacing: -.2px; color: var(--bh-ink); }
  .gp-brand-sub { font-size: 11.5px; font-weight: 600; color: var(--bh-ink-4); }
  .gp-title { font-size: var(--bh-t-xl); font-weight: 800; margin: 0 0 var(--bh-s-2); color: var(--bh-ink); }
  .gp-sub { font-size: var(--bh-t-sm); line-height: 1.6; color: var(--bh-ink-3); margin: 0 0 var(--bh-s-5); }
  .gp-field { margin-bottom: var(--bh-s-4); }
  .gp-input-wrap { position: relative; }
  .gp-input {
    width: 100%; min-height: 44px; padding: 10px 44px 10px 40px;
    border-radius: var(--bh-r-control); border: 1.5px solid var(--bh-line-strong);
    background: var(--bh-paper);
    font-family: inherit; font-size: var(--bh-t-base); color: var(--bh-ink);
    -webkit-appearance: none;
    transition: border-color var(--bh-dur-1) var(--bh-ease), box-shadow var(--bh-dur-1) var(--bh-ease);
  }
  .gp-input:focus {
    outline: none; border-color: var(--bh-accent);
    box-shadow: 0 0 0 3px rgba(11,63,168,.14);
  }
  .gp-input::placeholder { color: var(--bh-ink-4); opacity: 1; }
  .gp-ikon {
    position: absolute; left: 13px; top: 50%; transform: translateY(-50%);
    color: var(--bh-ink-4); pointer-events: none; display: flex;
  }
  .gp-eye {
    position: absolute; right: 4px; top: 50%; transform: translateY(-50%);
    width: 38px; height: 38px; border: none; background: transparent;
    color: var(--bh-ink-3); cursor: pointer; border-radius: 7px;
    display: flex; align-items: center; justify-content: center;
  }
  .gp-eye:hover { background: var(--bh-canvas-2); color: var(--bh-accent); }
  .gp-hint { font-size: 12px; color: var(--bh-ink-4); margin-top: 6px; }
  .gp-error {
    display: flex; gap: var(--bh-s-2); align-items: flex-start;
    padding: 11px 13px; margin-bottom: var(--bh-s-4); border-radius: var(--bh-r-control);
    background: var(--bh-danger-soft); border: 1px solid #fecaca; color: var(--bh-danger);
    font-size: var(--bh-t-sm); line-height: 1.5;
  }
  .gp-submit { width: 100%; min-height: 46px; margin-top: var(--bh-s-1); font-size: var(--bh-t-md); }
  .gp-back {
    width: 100%; min-height: 42px; margin-top: var(--bh-s-3); padding: 10px;
    display: flex; align-items: center; justify-content: center; gap: 7px;
    border: none; background: transparent; color: var(--bh-ink-3);
    font-family: inherit; font-size: var(--bh-t-sm);
    font-weight: 600; cursor: pointer; border-radius: var(--bh-r-control);
  }
  .gp-back:hover { background: var(--bh-canvas-2); color: var(--bh-accent); }
  .gp-success { text-align: center; padding: 8px 0 2px; }
  .gp-success-icon {
    width: 64px; height: 64px; border-radius: 50%; margin: 0 auto var(--bh-s-4);
    background: var(--bh-ok-soft); display: flex; align-items: center; justify-content: center;
  }
  .gp-note {
    margin-top: var(--bh-s-5); padding-top: var(--bh-s-4); border-top: 1px solid var(--bh-line);
    display: flex; gap: var(--bh-s-2); align-items: flex-start;
    font-size: 12px; color: var(--bh-ink-4); line-height: 1.55;
  }
  @media (max-width: 480px) {
    .gp-page { padding: var(--bh-s-4) var(--bh-s-3); align-items: flex-start; }
    .gp-card { padding: var(--bh-s-6) var(--bh-s-5) var(--bh-s-5); border-radius: 14px; }
  }
`;

const MI = ({ name, fill = false, size = 20, style: s = {} }) => (
  <span
    className="material-symbols-outlined"
    aria-hidden="true"
    style={{
      fontSize: size,
      fontVariationSettings: fill
        ? "'FILL' 1,'wght' 400,'GRAD' 0,'opsz' 24"
        : "'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 24",
      lineHeight: 1,
      userSelect: 'none',
      ...s,
    }}
  >
    {name}
  </span>
);

export default function GantiPassword() {
  const navigate = useNavigate();

  const [user] = useState(() => {
    try {
      const s = localStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });

  const [form, setForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [lihat, setLihat] = useState({ current: false, baru: false, ulang: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sukses, setSukses] = useState(false);

  const dashboard =
    { warga: '/warga', rt: '/rt', rw: '/rw', admin: '/dashboard' }[user?.role] || '/login';

  useEffect(() => {
    if (!localStorage.getItem('token') || !user) {
      navigate('/login', { replace: true });
    }
  }, [navigate, user]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const kirim = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password baru minimal 8 karakter.');
      return;
    }
    if (form.password !== form.password_confirmation) {
      setError('Konfirmasi password baru tidak cocok.');
      return;
    }
    if (form.password === form.current_password) {
      setError('Password baru harus berbeda dari password saat ini.');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/ganti-password`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSukses(true);
      setForm({ current_password: '', password: '', password_confirmation: '' });
    } catch (err) {
      const data = err.response?.data;
      setError(
        data?.errors?.current_password?.[0] ||
          data?.errors?.password?.[0] ||
          data?.message ||
          'Gagal mengganti password. Coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  const kolom = [
    {
      key: 'current_password',
      label: 'Password saat ini',
      lihatKey: 'current',
      autoComplete: 'current-password',
    },
    { key: 'password', label: 'Password baru', lihatKey: 'baru', autoComplete: 'new-password' },
    {
      key: 'password_confirmation',
      label: 'Ulangi password baru',
      lihatKey: 'ulang',
      autoComplete: 'new-password',
    },
  ];

  return (
    <div className="gp-page">
      <style>{CSS}</style>

      <div className="gp-card">
        <div className="gp-brand">
          <div className="gp-logo">
            <MI name="lock" fill size={20} style={{ color: '#fff' }} />
          </div>
          <div>
            <div className="gp-brand-name">
              BANSOS<span style={{ color: 'var(--bh-accent)' }}>HUB</span>
            </div>
            <div className="gp-brand-sub">Keamanan Akun</div>
          </div>
        </div>

        {sukses ? (
          <div className="gp-success">
            <div className="gp-success-icon">
              <MI name="check_circle" fill size={34} style={{ color: 'var(--bh-ok)' }} />
            </div>
            <h1 className="gp-title">Password berhasil diganti</h1>
            <p className="gp-sub" style={{ marginBottom: 18 }}>
              Mulai sekarang gunakan password baru saat login. Sesi di perangkat lain sudah
              otomatis dikeluarkan.
            </p>
            <button
              className="bh-btn bh-btn--primary gp-submit"
              onClick={() => navigate(dashboard)}
            >
              <MI name="arrow_back" size={17} /> Kembali ke Dashboard
            </button>
          </div>
        ) : (
          <>
            <h1 className="gp-title">Ganti Password</h1>
            <p className="gp-sub">
              Masukkan password saat ini, lalu pilih password baru minimal 8 karakter.
            </p>

            {error && (
              <div className="gp-error" role="alert">
                <MI name="error" fill size={16} style={{ marginTop: 1, flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={kirim}>
              {kolom.map(({ key, label, lihatKey, autoComplete }) => (
                <div className="gp-field" key={key}>
                  <label className="bh-label" htmlFor={key}>
                    {label}
                  </label>
                  <div className="gp-input-wrap">
                    <span className="gp-ikon">
                      <MI name="lock" size={17} />
                    </span>
                    <input
                      id={key}
                      className="gp-input"
                      type={lihat[lihatKey] ? 'text' : 'password'}
                      autoComplete={autoComplete}
                      value={form[key]}
                      onChange={(e) => set(key, e.target.value)}
                      placeholder={
                        key === 'current_password'
                          ? 'Password yang dipakai sekarang'
                          : 'Minimal 8 karakter'
                      }
                      required
                      minLength={key === 'current_password' ? undefined : 8}
                    />
                    <button
                      type="button"
                      className="gp-eye"
                      aria-label={
                        lihat[lihatKey] ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                      aria-pressed={lihat[lihatKey]}
                      onClick={() => setLihat((l) => ({ ...l, [lihatKey]: !l[lihatKey] }))}
                    >
                      <MI name={lihat[lihatKey] ? 'visibility_off' : 'visibility'} size={18} />
                    </button>
                  </div>
                  {key === 'password' && (
                    <div className="gp-hint">Gunakan kombinasi yang tidak mudah ditebak.</div>
                  )}
                </div>
              ))}

              <button
                className="bh-btn bh-btn--primary gp-submit"
                type="submit"
                disabled={loading}
                aria-busy={loading}
              >
                <MI name={loading ? 'hourglass_empty' : 'lock'} size={17} />
                {loading ? 'Menyimpan...' : 'Simpan Password Baru'}
              </button>
            </form>
          </>
        )}

        {!sukses && (
          <button className="gp-back" onClick={() => navigate(dashboard)}>
            <MI name="arrow_back" size={15} /> Kembali ke Dashboard
          </button>
        )}

        {!sukses && (
          <div className="gp-note">
            <MI name="info" size={15} style={{ marginTop: 1, flexShrink: 0 }} />
            <span>
              Setelah password berubah, semua sesi di perangkat lain otomatis keluar. Perangkat
              yang sedang kamu pakai tetap masuk.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
