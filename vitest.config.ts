import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const workspacePackage = (path: string) => fileURLToPath(new URL(`./packages/${path}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@whiteboard/document': workspacePackage('document/src/index.ts'),
      '@whiteboard/compiler': workspacePackage('compiler/src/index.ts'),
      '@whiteboard/renderer': workspacePackage('renderer/src/index.tsx'),
    },
  },
  test: {
    environment: 'node',
    include: ['packages/*/test/**/*.test.{ts,tsx}'],
  },
});
