import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Tiap test mulai dari DOM kosong dan localStorage bersih, supaya sisa token
// atau elemen dari test sebelumnya tidak bocor ke test berikutnya.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
