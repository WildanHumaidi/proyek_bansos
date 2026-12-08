import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import RegisterWarga from './pages/RegisterWarga';
import GalatBoundary from './components/GalatBoundary';
import { getUser } from './lib/api';

/* ─── Pemuatan halaman ───────────────────────────────────────────────────────
   Sebelumnya SEMUA halaman diimpor statis, jadi pengunjung landing page ikut
   mengunduh empat dashboard (Admin 3.971 baris, RT 3.072, Warga 1.953, RW
   1.464) beserta gsap dan motion — 545 KB untuk halaman yang tidak mereka
   buka. Halaman yang jarang dipakai sekarang dimuat saat rutenya dibuka.

   Login dan Register tetap statis: keduanya tujuan utama pengunjung, dan
   menunda formulir masuk beberapa ratus milidetik justru terasa lambat.
   ─────────────────────────────────────────────────────────────────────────── */
const LandingPage = lazy(() => import('./pages/LandingPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const RtDashboard = lazy(() => import('./pages/RtDashboard'));
const RwDashboard = lazy(() => import('./pages/RwDashboard'));
const WargaDashboard = lazy(() => import('./pages/WargaDashboard'));
const DiagnosaKoneksi = lazy(() => import('./pages/DiagnosaKoneksi'));
const GantiPassword = lazy(() => import('./pages/GantiPassword'));

/* Penanda saat modul halaman sedang diunduh. Sengaja tanpa spinner berputar:
   di koneksi lambat spinner yang berputar lama terasa seperti aplikasi rusak,
   sedangkan satu baris teks tenang tidak. */
function Memuat() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '60dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--bh-ink-3)',
        fontSize: 'var(--bh-t-sm)',
      }}
    >
      Memuat halaman…
    </div>
  );
}

/* Proteksi route — cek token & role */
function Protected({ roles, children }) {
  const user = getUser();
  if (!user || !localStorage.getItem('token')) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <GalatBoundary>
      <Router>
        <Suspense fallback={<Memuat />}>
          <Routes>
            {/* Root → beranda publik (tanpa login) / redirect cerdas jika sudah login */}
            <Route path="/" element={<LandingPage />} />

            {/* Autentikasi */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<RegisterWarga />} />

            {/* Ganti password — semua peran yang sudah login */}
            <Route
              path="/ganti-password"
              element={
                <Protected>
                  <GantiPassword />
                </Protected>
              }
            />

            {/* Dashboard Admin */}
            <Route
              path="/dashboard"
              element={
                <Protected roles={['admin']}>
                  <AdminDashboard />
                </Protected>
              }
            />

            {/* Dashboard RT */}
            <Route
              path="/rt"
              element={
                <Protected roles={['rt']}>
                  <RtDashboard />
                </Protected>
              }
            />

            {/* Dashboard RW */}
            <Route
              path="/rw"
              element={
                <Protected roles={['rw']}>
                  <RwDashboard />
                </Protected>
              }
            />

            {/* Dashboard Warga */}
            <Route
              path="/warga"
              element={
                <Protected roles={['warga']}>
                  <WargaDashboard />
                </Protected>
              }
            />

            {/* Diagnosa Koneksi */}
            <Route path="/diagnosa" element={<DiagnosaKoneksi />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </Router>
    </GalatBoundary>
  );
}
