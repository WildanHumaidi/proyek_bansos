import axios from 'axios';

export const BASE_URL =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

export const API = BASE_URL;

export const getToken = () => localStorage.getItem('token');
export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

export const authHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
});

export const tok = getToken;
export const authH = authHeaders;

const api = axios.create({
  baseURL: BASE_URL,
  // R3 — batas tunggu request. Di jaringan lapangan request bisa menggantung
  // tanpa batas dan tombol tetap "Memuat..." selamanya. Import/export
  // (proses berat) memberi timeout sendiri yang lebih panjang.
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

/** Pesan ramah untuk kegagalan jaringan yang tidak punya respons server. */
export const pesanGalatJaringan = (error) => {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'Koneksi terlalu lambat atau terputus. Periksa sinyal, lalu coba lagi.';
  }
  if (!error.response) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.';
  }
  return error.response.data?.message || error.message;
};

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * R3 — pesan ramah untuk kegagalan jaringan yang tidak punya respons server.
 *
 * Dipakai juga di interceptor: `error.message` diganti dengan teks ini supaya
 * semua halaman yang sudah memakai pola `err.response?.data?.message ||
 * err.message` ikut menampilkan pesan yang bisa dipahami warga, tanpa perlu
 * menyentuh puluhan pemanggil. Pesan teknis asli tetap tersedia di
 * `error.pesanTeknis` untuk halaman diagnosa.
 */
const pesanJaringan = (error) => {
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'Koneksi terlalu lambat atau terputus. Periksa sinyal, lalu coba lagi.';
  }
  return 'Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.';
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.pesanTeknis = error.message;
      error.message = pesanJaringan(error);
    }

    if (error.response && error.response.status === 401) {
      console.warn('Token tidak valid atau kedaluwarsa. Mengembalikan ke halaman login...');
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
