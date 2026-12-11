import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        jogo: fileURLToPath(new URL('./index.html', import.meta.url)),
        monge: fileURLToPath(new URL('./arte/monge.html', import.meta.url)),
        laboratorio: fileURLToPath(new URL('./arte/laboratorio.html', import.meta.url)),
      },
    },
  },
});
