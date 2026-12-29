import { defineConfig } from 'astro/config';

// Vercel serves the site from the domain root. The GitHub Pages mirror passes
// BASE_PATH so every internal link resolves under the repository path.
export default defineConfig({
  site: 'https://sachibuendia.vercel.app',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  // These demos moved to the projects' own sites.
  redirects: {
    '/demos/carepath': 'https://sachibara0516.github.io/CarePath/',
    '/demos/finwell': 'https://sachibara0516.github.io/FinWell/',
    '/demos/resolve': 'https://sachibara0516.github.io/Resolve/',
  },
  build: { format: 'directory' },
  // Keep scripts in files so the Content-Security-Policy can forbid inline code.
  vite: { build: { assetsInlineLimit: 0 } },
});
