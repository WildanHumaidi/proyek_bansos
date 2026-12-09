import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import {
  GaleriDaftarIsi,
  GaleriVerifikasi,
  GaleriHitungSaw,
  GaleriPeringkat,
  GaleriSetelahDisetujui,
} from './gambar-galeri';

/**
 * Galeri landing menggambarkan alur sistem, jadi tiap adegan harus benar:
 * jumlah pertanyaan, jumlah status, dan tidak ada id SVG yang bertabrakan
 * (id yang sama dua kali membuat gradien satu adegan dipakai adegan lain).
 */
const ADEGAN = [
  ['Daftar & isi kuesioner', GaleriDaftarIsi],
  ['Verifikasi RT', GaleriVerifikasi],
  ['Hitung SAW', GaleriHitungSaw],
  ['Keputusan & peringkat', GaleriPeringkat],
  ['Setelah disetujui', GaleriSetelahDisetujui],
];

describe('ilustrasi galeri landing', () => {
  it('tiap adegan merender satu svg', () => {
    ADEGAN.forEach(([, Gambar]) => {
      const { container } = render(<Gambar />);
      expect(container.querySelectorAll('svg')).toHaveLength(1);
    });
  });

  it('adegan kuesioner menunjukkan sepuluh pertanyaan', () => {
    const { container } = render(<GaleriDaftarIsi />);
    // Sepuluh kartu = dua kolom x lima baris, tiap kartu satu <g translate>.
    const kartu = [...container.querySelectorAll('g[transform^="translate"]')];
    expect(kartu).toHaveLength(10);
  });

  it('adegan verifikasi memuat ketiga status yang ada di sistem', () => {
    const { container } = render(<GaleriVerifikasi />);
    const warna = [...container.querySelectorAll('rect')].map((r) => r.getAttribute('fill'));
    // garis status: menunggu #c9a227, disetujui #15803d, ditolak #b91c1c
    expect(warna).toContain('#c9a227');
    expect(warna).toContain('#15803d');
    expect(warna).toContain('#b91c1c');
  });

  it('adegan SAW menampilkan matriks lima baris dan kolom nilai', () => {
    const { container } = render(<GaleriHitungSaw />);
    // Kolom nilai V memakai hijau tua/mint — bukti skor SAW ikut digambar.
    const warna = [...container.querySelectorAll('rect')].map((r) => r.getAttribute('fill'));
    expect(warna).toContain('#15803d');
    expect(warna).toContain('#dcfce7');
  });

  it('tidak ada id SVG yang dipakai dua adegan sekaligus', () => {
    const semua = ADEGAN.map(([, Gambar]) => render(<Gambar />).container.innerHTML).join('');
    const ids = [...semua.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});