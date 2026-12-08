/**
 * DiagnosaKoneksi.jsx — halaman pemeriksa koneksi backend.
 *
 * Akses: /diagnosa. Dipakai kalau dashboard menampilkan data 0 semua.
 * Setiap baris dijalankan berurutan; hasilnya menampilkan status, penjelasan,
 * dan detail teknis singkat.
 *
 * Perubahan dari versi sebelumnya:
 * - Emoji (centang/silang/jam) diganti ikon Material Symbols. Emoji dirender
 *   berbeda di tiap OS dan warnanya tidak bisa diatur.
 * - Label status diterjemahkan ke Bahasa Indonesia, bukan nilai internal
 *   mentah yang bocor ke antarmuka.
 * - Hasil tidak lagi menyalin seluruh objek tes (termasuk fungsi `run` dan
 *   `check`) ke dalam state; hanya field yang ditampilkan.
 * - Warna dan jarak memakai token design.css.
 */
import { useState } from 'react';
import axios from 'axios';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

const TES = [
  {
    label: 'Backend hidup?',
    desc: 'POST /api/login tanpa isi harus dijawab server (422/405), bukan gagal jaringan.',
    run: () =>
      axios.post(`${BASE}/login`, {}).catch((e) => {
        if (e.response) return e.response;
        throw e;
      }),
    check: (res) => [200, 422, 405, 401].includes(res.status),
  },
  {
    label: 'CORS aktif?',
    desc: 'Permintaan dari halaman ini ke API tidak diblokir browser.',
    run: () =>
      axios.post(`${BASE}/login`, {}).catch((e) => {
        if (e.response) return e.response;
        throw e;
      }),
    check: (res) => Boolean(res),
  },
  {
    label: 'Login bisa?',
    desc: 'POST /api/login dengan akun admin harus mengembalikan token.',
    run: () => axios.post(`${BASE}/login`, { username: 'admin', password: 'password' }),
    check: (res) => Boolean(res.data?.token),
  },
  {
    label: 'Token dikenali?',
    desc: 'GET /api/users memakai token dari localStorage.',
    run: () => {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Belum ada token di perangkat ini. Masuk dulu lewat halaman login.');
      }
      return axios.get(`${BASE}/users`, { headers: { Authorization: `Bearer ${token}` } });
    },
    check: (res) => Boolean(res.data?.success),
  },
  {
    label: 'Data pengajuan terbaca?',
    desc: 'GET /api/admin/pengajuan',
    run: () => {
      const token = localStorage.getItem('token');
      return axios.get(`${BASE}/admin/pengajuan`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    check: (res) => Boolean(res.data?.success),
  },
  {
    label: 'Perhitungan SAW tersedia?',
    desc: 'GET /api/saw/hitung',
    run: () => {
      const token = localStorage.getItem('token');
      return axios.get(`${BASE}/saw/hitung`, { headers: { Authorization: `Bearer ${token}` } });
    },
    check: (res) => Boolean(res.data?.success) || res.status === 404,
  },
  {
    label: 'Catatan aktivitas terbaca?',
    desc: 'GET /api/logs',
    run: () => {
      const token = localStorage.getItem('token');
      return axios.get(`${BASE}/logs`, { headers: { Authorization: `Bearer ${token}` } });
    },
    check: (res) => Boolean(res.data?.success),
  },
];

const TAMPILAN = {
  ok: { ikon: 'check_circle', label: 'Berhasil', jenis: 'ok' },
  warn: { ikon: 'warning', label: 'Perlu dicek', jenis: 'warn' },
  error: { ikon: 'error', label: 'Gagal', jenis: 'danger' },
  menunggu: { ikon: 'schedule', label: 'Menunggu', jenis: 'muted' },
};

/* Solusi yang ditampilkan setelah pemeriksaan selesai. Ditulis sebagai data,
   bukan JSX berulang, supaya satu baris bisa diubah tanpa menyentuh struktur. */
const SOLUSI = [
  {
    masalah: 'ERR_NETWORK',
    tindakan: 'Jalankan backend: php artisan serve di folder Laravel.',
  },
  {
    masalah: 'CORS diblokir',
    tindakan: 'Tambahkan http://localhost:5173 ke config/cors.php, bagian allowed_origins.',
  },
  {
    masalah: '401 Unauthorized',
    tindakan: 'Token kedaluwarsa. Keluar lalu masuk lagi.',
  },
  {
    masalah: '404 pada /logs',
    tindakan: 'Pastikan routes/api.php versi terbaru sudah tersimpan.',
  },
  {
    masalah: 'Data 0 padahal status berhasil',
    tindakan: 'Database kosong atau data belum diimpor.',
  },
];

export default function DiagnosaKoneksi() {
  const [hasil, setHasil] = useState([]);
  const [berjalan, setBerjalan] = useState(false);
  const [sudahJalan, setSudahJalan] = useState(false);

  const jalankan = async () => {
    setBerjalan(true);
    setSudahJalan(false);
    setHasil([]);

    const kumpulan = [];
    for (let i = 0; i < TES.length; i += 1) {
      const t = TES[i];
      kumpulan.push({ label: t.label, desc: t.desc, status: 'menunggu', detail: '' });
      setHasil(kumpulan.map((k) => ({ ...k })));

      // Inisialisasi di sini, bukan `let status = 'error'`: eslint benar bahwa
      // nilai awal itu selalu ditimpa di kedua cabang try/catch.
      let status;
      let detail;
      try {
        const res = await t.run();
        status = t.check(res) ? 'ok' : 'warn';
        detail = `HTTP ${res.status} — ${JSON.stringify(res.data).slice(0, 120)}`;
      } catch (e) {
        status = 'error';
        detail = e.message || String(e);
        if (e.code === 'ERR_NETWORK') {
          detail =
            'Tidak bisa menghubungi server. Pastikan php artisan serve sudah berjalan dan alamat API di .env benar.';
        }
      }
      kumpulan[i] = { label: t.label, desc: t.desc, status, detail };
      setHasil(kumpulan.map((k) => ({ ...k })));
    }

    setBerjalan(false);
    setSudahJalan(true);
  };

  const jumlahGagal = hasil.filter((h) => h.status === 'error').length;

  return (
    <div className="dg-page">
      <style>{CSS}</style>

      <header className="dg-head">
        <div>
          <h1 className="dg-judul">Diagnosa Koneksi</h1>
          <p className="dg-sub">
            Jalankan pemeriksaan ini kalau dashboard menampilkan angka 0 semua atau data tidak
            muncul.
          </p>
        </div>
        <button
          type="button"
          className="bh-btn bh-btn--primary"
          onClick={jalankan}
          disabled={berjalan}
          aria-busy={berjalan}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 17 }} aria-hidden="true">
            {berjalan ? 'hourglass_empty' : 'play_arrow'}
          </span>
          {berjalan ? 'Menjalankan…' : 'Jalankan Semua Pemeriksaan'}
        </button>
      </header>

      {sudahJalan && (
        <p className="dg-ringkas" role="status">
          {jumlahGagal === 0
            ? 'Semua pemeriksaan lolos. Kalau data masih 0, kemungkinan database-nya kosong.'
            : `${jumlahGagal} pemeriksaan gagal. Lihat detail di bawah.`}
        </p>
      )}

      <ol className="dg-daftar">
        {hasil.map((h) => {
          const t = TAMPILAN[h.status] || TAMPILAN.menunggu;
          return (
            <li key={h.label} className={`dg-butir dg-butir--${t.jenis}`}>
              <div className="dg-butir__atas">
                <span className="dg-butir__nama">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 19 }}
                    aria-hidden="true"
                  >
                    {t.ikon}
                  </span>
                  {h.label}
                </span>
                <span className={`bh-badge bh-badge--${t.jenis}`}>{t.label}</span>
              </div>
              <p className="dg-butir__desc">{h.desc}</p>
              {h.detail && <code className="dg-butir__detail">{h.detail}</code>}
            </li>
          );
        })}
      </ol>

      {sudahJalan && (
        <section className="bh-panel dg-solusi">
          <h2 className="dg-solusi__judul">Kalau ada yang gagal</h2>
          <dl className="dg-solusi__daftar">
            {SOLUSI.map((s) => (
              <div key={s.masalah}>
                <dt>{s.masalah}</dt>
                <dd>{s.tindakan}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}

const CSS = `
  .dg-page {
    max-width: 760px;
    margin: 0 auto;
    padding: var(--bh-s-8) var(--bh-s-5) var(--bh-s-9);
    background: var(--bh-canvas);
    min-height: 100dvh;
  }
  .dg-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--bh-s-4);
    flex-wrap: wrap;
    margin-bottom: var(--bh-s-5);
  }
  .dg-judul {
    font-size: var(--bh-t-xl);
    font-weight: 800;
    color: var(--bh-ink);
    margin-bottom: var(--bh-s-1);
  }
  .dg-sub {
    font-size: var(--bh-t-sm);
    color: var(--bh-ink-3);
    line-height: 1.6;
    max-width: 52ch;
  }
  .dg-ringkas {
    font-size: var(--bh-t-sm);
    color: var(--bh-ink-2);
    background: var(--bh-accent-soft);
    border: 1px solid var(--bh-line-strong);
    border-radius: var(--bh-r-control);
    padding: 11px 14px;
    margin-bottom: var(--bh-s-4);
  }
  .dg-daftar {
    display: flex;
    flex-direction: column;
    gap: var(--bh-s-2);
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .dg-butir {
    background: var(--bh-paper);
    border: 1px solid var(--bh-line);
    border-left: 3px solid var(--bh-line-strong);
    border-radius: var(--bh-r-card);
    padding: var(--bh-s-4);
  }
  .dg-butir--ok { border-left-color: var(--bh-ok); }
  .dg-butir--warn { border-left-color: var(--bh-warn); }
  .dg-butir--danger { border-left-color: var(--bh-danger); }
  .dg-butir--muted { border-left-color: var(--bh-line-strong); }
  .dg-butir__atas {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--bh-s-3);
    flex-wrap: wrap;
    margin-bottom: var(--bh-s-1);
  }
  .dg-butir__nama {
    display: flex;
    align-items: center;
    gap: var(--bh-s-2);
    font-size: var(--bh-t-base);
    font-weight: 700;
    color: var(--bh-ink);
  }
  .dg-butir--ok .dg-butir__nama .material-symbols-outlined { color: var(--bh-ok); }
  .dg-butir--warn .dg-butir__nama .material-symbols-outlined { color: var(--bh-warn); }
  .dg-butir--danger .dg-butir__nama .material-symbols-outlined { color: var(--bh-danger); }
  .dg-butir--muted .dg-butir__nama .material-symbols-outlined { color: var(--bh-ink-4); }
  .dg-butir__desc {
    font-size: 12.5px;
    color: var(--bh-ink-4);
    line-height: 1.55;
    margin-bottom: var(--bh-s-2);
  }
  .dg-butir__detail {
    display: block;
    font-family: var(--bh-font-mono);
    font-size: 11.5px;
    line-height: 1.5;
    color: var(--bh-ink-3);
    background: var(--bh-canvas);
    border-radius: 6px;
    padding: 8px 10px;
    overflow-wrap: anywhere;
  }
  .dg-solusi { margin-top: var(--bh-s-5); padding: var(--bh-s-5); }
  .dg-solusi__judul {
    font-size: var(--bh-t-base);
    font-weight: 800;
    margin-bottom: var(--bh-s-3);
  }
  .dg-solusi__daftar { display: flex; flex-direction: column; gap: var(--bh-s-2); }
  .dg-solusi__daftar dt {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--bh-ink-2);
  }
  .dg-solusi__daftar dd {
    font-size: 12.5px;
    color: var(--bh-ink-3);
    line-height: 1.55;
    margin: 0;
  }
  @media (max-width: 600px) {
    .dg-page { padding: var(--bh-s-5) var(--bh-s-3) var(--bh-s-8); }
    .dg-head { flex-direction: column; }
    .dg-head > button { width: 100%; justify-content: center; }
  }
`;
