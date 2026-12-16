import { defineConfig } from 'vite';

const allowedHosts = ['fc7b370284a081918aea8fcd1428d92f--3000--preview.chatgpt.site'];

export default defineConfig(({ mode }) => ({
  server: { allowedHosts },
  preview: { allowedHosts },
  ...(mode === 'public-site' && {
    base: './',
    build: { copyPublicDir: false, outDir: 'dist-public' },
  }),
}));
