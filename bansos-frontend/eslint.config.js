import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  // Komponen vendor react-bits (diambil apa adanya dari registry lewat
  // `shadcn add`). Isinya memakai pola ref-saat-render milik gsap/motion yang
  // ditandai error oleh aturan React 19. Memperbaikinya berarti mem-fork
  // komponen pihak ketiga dan kehilangan pembaruan upstream; berkas ini
  // sengaja tidak disentuh dan tidak dilint.
  globalIgnores(['dist', 'src/components/Aurora.jsx', 'src/components/GradientText.jsx', 'src/components/AnimatedContent.jsx', 'src/components/SplitText.jsx', 'src/components/CountUp.jsx']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-empty': 'warn',
      'no-useless-assignment': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
]);
