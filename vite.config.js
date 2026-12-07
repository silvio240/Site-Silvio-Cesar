import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minify } from 'html-minifier-terser';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(root, 'dist');

export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: output,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(root, 'index.html'),
        carrossel: resolve(root, 'carrossel.html')
      }
    }
  },
  plugins: [{
    name: 'minify-html',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return minify(html, {
          collapseWhitespace: true,
          removeComments: true,
          removeRedundantAttributes: true,
          collapseBooleanAttributes: true,
          minifyCSS: true,
          minifyJS: false
        });
      }
    }
  }, {
    name: 'copy-site-metadata',
    writeBundle() {
      mkdirSync(output, { recursive: true });
      for (const file of ['robots.txt', 'sitemap.xml', 'THIRD_PARTY_NOTICES.md']) {
        copyFileSync(resolve(root, file), resolve(output, file));
      }
    }
  }],
});
