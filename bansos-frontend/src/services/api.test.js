import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';

/**
 * R3 — instance axios wajib punya batas tunggu, dan kegagalan jaringan harus
 * memunculkan pesan yang bisa dipahami warga, bukan "Network Error".
 *
 * Instance dibuat ulang tiap test (modul di-reset) supaya interceptor tidak
 * menumpuk dan setiap test mulai dari konfigurasi murni.
 */
describe('services/api', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('instance punya timeout 15 detik', async () => {
    const { default: api } = await import('./api.js');
    expect(api.defaults.timeout).toBe(15000);
  });

  it('kegagalan tanpa respons diganti pesan ramah, pesan teknis disimpan', async () => {
    const { default: api } = await import('./api.js');

    // Tiru request yang timeout: axios melempar AxiosError tanpa response.
    const galat = new axios.AxiosError(
      'timeout of 15000ms exceeded',
      'ECONNABORTED',
      { url: '/kriteria' }
    );

    // Jangan di-await: promise yang ditolak harus diserahkan ke expect().rejects.
    const diteruskan = api.interceptors.response.handlers[0].rejected(galat);

    await expect(diteruskan).rejects.toMatchObject({
      message: 'Koneksi terlalu lambat atau terputus. Periksa sinyal, lalu coba lagi.',
      pesanTeknis: 'timeout of 15000ms exceeded',
    });
  });

  it('kegagalan jaringan biasa (tanpa timeout) memakai pesan koneksi', async () => {
    const { default: api } = await import('./api.js');

    const galat = new axios.AxiosError('Network Error', 'ERR_NETWORK', { url: '/kriteria' });

    const diteruskan = api.interceptors.response.handlers[0].rejected(galat);

    await expect(diteruskan).rejects.toMatchObject({
      message: 'Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.',
    });
  });

  it('respons server dengan pesan tidak ditimpa', async () => {
    const { default: api } = await import('./api.js');

    const galat = new axios.AxiosError('Request failed with status code 422', 'ERR_BAD_REQUEST', {
      url: '/kriteria',
    });
    galat.response = { status: 422, data: { message: 'Bobot wajib berjumlah 100.' } };

    const diteruskan = api.interceptors.response.handlers[0].rejected(galat);

    await expect(diteruskan).rejects.toMatchObject({
      message: 'Request failed with status code 422',
    });
  });
});
