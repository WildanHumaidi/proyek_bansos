import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import GalatBoundary from './GalatBoundary';

/** Komponen yang sengaja melempar error saat dirender. */
function Peledak() {
  throw new Error('render meledak');
}

describe('GalatBoundary', () => {
  beforeEach(() => {
    // React mencatat error boundary ke console.error; itu wajar, jangan
    // memenuhi output test.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menampilkan pesan ramah ketika anak gagal dirender', () => {
    render(
      <GalatBoundary>
        <Peledak />
      </GalatBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Halaman ini gagal dimuat/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /muat ulang halaman/i })).toBeInTheDocument();
  });

  it('tidak menampilkan stack trace di klien produksi (teks error mentah)', () => {
    render(
      <GalatBoundary>
        <Peledak />
      </GalatBoundary>
    );

    // Pesan error internal tidak boleh tampil mentah kepada warga.
    expect(screen.queryByText('render meledak')).not.toBeInTheDocument();
  });

  it('merender anak normal tanpa gangguan', () => {
    render(
      <GalatBoundary>
        <p>isi aman</p>
      </GalatBoundary>
    );

    expect(screen.getByText('isi aman')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
