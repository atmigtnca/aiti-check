import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')).version as string;

const LEXICON_BUILD_ONLY_FIELDS = ['test_detect_pos', 'test_detect_neg', 'regex_detect', 'regex_detect_exclude'] as const;

export function slimLexiconJson(code: string): string {
  const parsed = JSON.parse(code) as { entries: Record<string, unknown>[] };
  const entries = parsed.entries.map((entry) => {
    const slim: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(entry)) {
      if (!(LEXICON_BUILD_ONLY_FIELDS as readonly string[]).includes(key)) slim[key] = value;
    }
    return slim;
  });
  return JSON.stringify({ entries });
}

function lexiconSlimPlugin(): Plugin {
  return {
    name: 'lexicon-slim',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!id.split('?')[0].endsWith('lexicon.json')) return null;
      return slimLexiconJson(code);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    lexiconSlimPlugin(),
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
    include: ['test/*.test.ts', 'test/patterns/*.test.ts'],
  },
});
