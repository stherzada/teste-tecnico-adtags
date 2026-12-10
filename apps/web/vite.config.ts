import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const PUBLIC_ASSET_IMPORT = /^\/[^/]+\.(png|svg|jpe?g|gif|webp)$/;
const PUBLIC_ASSET_PREFIX = '\0public-asset:';

function publicAssetsAsUrls(): Plugin {
  return {
    name: 'public-assets-as-urls',
    enforce: 'pre',
    resolveId(id) {
      return PUBLIC_ASSET_IMPORT.test(id) ? PUBLIC_ASSET_PREFIX + id : null;
    },
    load(id) {
      return id.startsWith(PUBLIC_ASSET_PREFIX)
        ? `export default ${JSON.stringify(id.slice(PUBLIC_ASSET_PREFIX.length))};`
        : null;
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'test' ? [publicAssetsAsUrls()] : [])],
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
}));
