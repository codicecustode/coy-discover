import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'client',
  publicDir: '../public',
  build: { outDir: '../dist', emptyOutDir: true },
  server: { fs: { allow: ['client', 'public', 'node_modules'].map(dir => resolve(dir)) } }
});
