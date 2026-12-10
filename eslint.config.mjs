import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['**/node_modules', '**/dist', '**/coverage']),

  globalIgnores([
    'apps/web/src/components/AsyncBannerModal',
    'apps/web/src/components/CardProject',
    'apps/web/src/components/ChangeHistory',
    'apps/web/src/components/ConfigRepository',
    'apps/web/src/components/CreateScriptTag',
    'apps/web/src/components/FilterData',
    'apps/web/src/components/FormRepository',
    'apps/web/src/components/listTags',
    'apps/web/src/components/Tabs',
    'apps/web/src/components/Pagination',
    'apps/web/src/components/TagInput',
    'apps/web/src/components/index.ts',
  ]),

  js.configs.recommended,
  tseslint.configs.recommended,

  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    extends: [
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
  },

  {
    files: ['apps/banner/src/**/*.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },

  {
    files: ['apps/api/**/*.ts', 'scripts/**/*.mjs', 'apps/banner/scripts/**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },

  {
    files: ['**/*.config.{js,mjs,cjs,ts}'],
    languageOptions: {
      globals: globals.node,
    },
  },

  prettier,
]);
