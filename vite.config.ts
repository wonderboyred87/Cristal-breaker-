import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function collectReferencedSrcAssets(srcDir: string): Set<string> {
  const refs = new Set<string>();
  const pattern = /\/src\/assets\/[A-Za-z0-9_./-]+/g;

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'assets') continue;
        walk(fullPath);
      } else if (/\.(ts|tsx|js|jsx|css|html)$/.test(entry.name)) {
        const text = fs.readFileSync(fullPath, 'utf8');
        let match: RegExpExecArray | null;
        while ((match = pattern.exec(text)) !== null) {
          refs.add(match[0].replace(/^\//, ''));
        }
      }
    }
  };

  if (fs.existsSync(srcDir)) {
    walk(srcDir);
  }
  return refs;
}

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies only referenced src/assets files into dist/ so URLs like
      // "/src/assets/images/..." resolve cleanly without bloating GitHub Pages.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcDir = path.resolve(__dirname, 'src');
          if (!fs.existsSync(distDir)) {
            return;
          }
          const referenced = collectReferencedSrcAssets(srcDir);
          for (const relPath of referenced) {
            const sourceFile = path.resolve(__dirname, relPath);
            const targetFile = path.resolve(distDir, relPath);
            if (fs.existsSync(sourceFile)) {
              fs.mkdirSync(path.dirname(targetFile), {recursive: true});
              fs.copyFileSync(sourceFile, targetFile);
            }
          }
          fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
