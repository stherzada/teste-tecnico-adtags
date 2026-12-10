import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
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

function apiProxyTarget(mode: string): string {
  const { API_PROXY_TARGET } = loadEnv(mode, import.meta.dirname, '');
  if (!API_PROXY_TARGET || !URL.canParse(API_PROXY_TARGET)) {
    throw new Error(
      `\n❌ Configuração inválida em apps/web/.env:\n  • API_PROXY_TARGET: esperado uma URL, como http://localhost:3333 (${
        API_PROXY_TARGET ? `recebido "${API_PROXY_TARGET}"` : 'ausente'
      })\n`,
    );
  }
  return API_PROXY_TARGET;
}

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), ...(mode === 'test' ? [publicAssetsAsUrls()] : [])],
  server: {
    port: 5173,
    proxy: command === 'serve' && mode !== 'test' ? { '/api': apiProxyTarget(mode) } : undefined,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
}));
