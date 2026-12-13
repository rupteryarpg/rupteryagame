import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  build: {
    target: 'es2022',
    // produção: código minificado e sem mapas de fonte (o navegador recebe só o necessário para rodar)
    sourcemap: false,
    minify: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        jogo: fileURLToPath(new URL('./index.html', import.meta.url)),
        monge: fileURLToPath(new URL('./arte/monge.html', import.meta.url)),
        fundicao: fileURLToPath(new URL('./arte/fundicao-teste.html', import.meta.url)),
      },
    },
  },
});
