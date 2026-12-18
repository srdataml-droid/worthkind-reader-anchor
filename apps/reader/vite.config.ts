import { defineConfig, loadEnv } from 'vite';
import { readOnlineSettings } from './src/online/settings';

export default defineConfig(({ mode }) => {
  const online = readOnlineSettings(loadEnv(mode, process.cwd()));
  return {
    base: process.env.WORTHKIND_SERVICES === '1' ? '/reader/' : './',
    plugins: online ? [{
      name: 'reader-online-connection-policy',
      transformIndexHtml(html) {
        return html.replace("connect-src 'self' blob:;", `connect-src 'self' blob: ${online.origin};`);
      },
    }] : [],
    publicDir: 'public',
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('pdfjs-dist')) return 'pdf-reader';
            if (id.includes('epubjs')) return 'epub-reader';
            if (id.includes('kokoro-js')) return 'kokoro-engine';
            if (id.includes('piper-tts-web')) return 'piper-engine';
          },
        },
      },
    },
    optimizeDeps: {
      exclude: ['pdfjs-dist'],
    },
  };
});
