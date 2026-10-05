import { defineConfig } from 'vite';

// GitHub Pages serves the site from /<repo>/. In Actions we derive the base from the
// repository name; everywhere else a relative base keeps `vite preview` and file hosting working.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = process.env.CHOPE_BASE ?? (process.env.GITHUB_ACTIONS && repo ? `/${repo}/` : './');

export default defineConfig({
  base,
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2500,
    assetsInlineLimit: 0,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
