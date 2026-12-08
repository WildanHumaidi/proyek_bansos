import { Component } from 'react';

/**
 * R2 — jaring pengaman render.
 *
 * Tanpa boundary, satu error di dalam pohon komponen membuat React melepas
 * seluruh pohon: halaman jadi putih kosong tanpa pesan, dan warga di lapangan
 * tidak tahu harus berbuat apa. Boundary ini menahan error di satu halaman,
 * menampilkan pesan yang bisa ditindaklanjuti, dan menyediakan dua jalan
 * keluar (muat ulang / kembali ke halaman awal) tanpa harus menutup browser.
 */
export default class GalatBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { galat: null, info: null };
  }

  static getDerivedStateFromError(galat) {
    return { galat };
  }

  componentDidCatch(galat, info) {
    // Simpan untuk diagnosa; jangan pernah ditampilkan mentah ke pengguna.
    this.setState({ info });
    console.error('Render gagal:', galat, info?.componentStack);
  }

  render() {
    const { galat } = this.state;

    if (!galat) return this.props.children;

    return (
      <div
        role="alert"
        style={{
          minHeight: '70dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
          textAlign: 'center',
          color: 'var(--bh-ink-2)',
          fontFamily: 'var(--bh-font)',
        }}
      >
        <h1 style={{ fontSize: 'var(--bh-t-lg)', margin: 0 }}>Halaman ini gagal dimuat</h1>
        <p style={{ maxWidth: 460, margin: 0, color: 'var(--bh-ink-3)' }}>
          Data Anda aman. Coba muat ulang halaman; bila masih gagal, kembali ke halaman awal
          lalu masuk lagi.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: 'var(--bh-accent)',
              color: 'var(--bh-accent-ink)',
              fontSize: 'var(--bh-t-base)',
              cursor: 'pointer',
            }}
          >
            Muat ulang halaman
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.href = '/';
            }}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: '1px solid var(--bh-line-strong)',
              background: 'transparent',
              color: 'var(--bh-ink-2)',
              fontSize: 'var(--bh-t-base)',
              cursor: 'pointer',
            }}
          >
            Kembali ke halaman awal
          </button>
        </div>
        {import.meta.env.DEV && (
          <pre
            style={{
              maxWidth: '90vw',
              overflow: 'auto',
              textAlign: 'left',
              fontSize: 12,
              color: 'var(--bh-danger)',
              background: 'var(--bh-danger-soft)',
              padding: 12,
              borderRadius: 8,
            }}
          >
            {String(galat?.stack || galat)}
          </pre>
        )}
      </div>
    );
  }
}
