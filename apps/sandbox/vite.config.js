import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const workspacePackage = (path) => fileURLToPath(new URL(`../../packages/${path}`, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@whiteboard/document': workspacePackage('document/src/index.ts'),
      '@whiteboard/compiler': workspacePackage('compiler/src/index.ts'),
      '@whiteboard/renderer': workspacePackage('renderer/src/index.tsx'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4174,
    strictPort: true,
  },
});
