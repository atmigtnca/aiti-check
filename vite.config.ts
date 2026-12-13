import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')).version as string;

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'deployed-version-file',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: `${JSON.stringify({ version })}\n`,
        });
      },
    },
  ],
  test: {
    globals: true,
    include: ['test/*.test.ts'],
  },
});
