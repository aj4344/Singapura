import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const SIM_IMPORT_BAN = {
  patterns: [
    { group: ['phaser', 'phaser/*'], message: 'src/sim must never import Phaser.' },
    {
      group: [
        '**/game/**',
        '**/ui/**',
        '**/audio/**',
        '**/save/**',
        '**/art/**',
        '**/dialogue/**',
        '**/i18n/**',
      ],
      message: 'src/sim is pure simulation: it may only import from src/sim and src/shared.',
    },
  ],
};

const BROWSER_GLOBALS = [
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'location',
  'history',
  'performance',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'setTimeout',
  'setInterval',
  'fetch',
  'AudioContext',
  'HTMLCanvasElement',
  'Image',
  'globalThis',
  'Date',
].map((name) => ({ name, message: `src/sim must stay deterministic and DOM-free: no ${name}.` }));

export default defineConfig(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'out/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', SIM_IMPORT_BAN],
      'no-restricted-globals': ['error', ...BROWSER_GLOBALS],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded rng passed into the sim.' },
      ],
    },
  },
  {
    files: ['src/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['phaser', 'phaser/*'],
              message: 'src/shared is used by the sim and must not import Phaser.',
            },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'src/shared is used by the sim: no Math.random.',
        },
      ],
    },
  },
);
