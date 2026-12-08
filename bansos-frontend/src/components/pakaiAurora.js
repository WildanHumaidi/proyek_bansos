/* ─── Helper panel merek ─────────────────────────────────────────────────────
   Fungsi dan komponen kecil yang dipakai PanelMerek, Login, dan Register.
   Dipisah dari PanelMerek.jsx karena file komponen yang juga mengekspor
   fungsi biasa mematikan Fast Refresh (react-refresh/only-export-components).
   ─────────────────────────────────────────────────────────────────────────── */

/**
 * Periksa apakah perangkat sanggup menjalankan shader WebGL.
 * Shader memakan GPU dan baterai; di HP kelas bawah dan mode hemat data,
 * latar dekoratif bukan alasan untuk itu.
 */
export function pakaiAurora() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.innerWidth < 900) return false;
  const koneksi = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (koneksi?.saveData) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    return Boolean(gl);
  } catch {
    return false;
  }
}
