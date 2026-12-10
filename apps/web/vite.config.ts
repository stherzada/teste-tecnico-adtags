import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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

const BANNER_DEMO_PATH = '/banner-demo';
const BANNER_DEMO_FILES: Record<string, { file: string; contentType: string }> = {
  'index.html': { file: '../banner/demo/index.html', contentType: 'text/html; charset=utf-8' },
  'banner-gpt.js': {
    file: '../banner/src/banner-gpt.js',
    contentType: 'text/javascript; charset=utf-8',
  },
};

function readBannerDemoFile(name: string) {
  return readFileSync(resolve(import.meta.dirname, BANNER_DEMO_FILES[name].file));
}

function bannerDemo(): Plugin {
  return {
    name: 'banner-demo',
    configureServer(server) {
      server.middlewares.use(BANNER_DEMO_PATH, (request, response, next) => {
        const pathname = (request.url ?? '/').split('?')[0];
        const name = pathname === '/' ? 'index.html' : pathname.slice(1);
        if (!(name in BANNER_DEMO_FILES)) return next();
        response.setHeader('Content-Type', BANNER_DEMO_FILES[name].contentType);
        response.setHeader('Cache-Control', 'no-store');
        response.end(readBannerDemoFile(name));
      });
    },
    generateBundle() {
      for (const name of Object.keys(BANNER_DEMO_FILES)) {
        this.emitFile({
          type: 'asset',
          fileName: `${BANNER_DEMO_PATH.slice(1)}/${name}`,
          source: readBannerDemoFile(name),
        });
      }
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
  plugins: [react(), bannerDemo(), ...(mode === 'test' ? [publicAssetsAsUrls()] : [])],
  server: {
    port: 5173,
    proxy: command === 'serve' && mode !== 'test' ? { '/api': apiProxyTarget(mode) } : undefined,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
}));
