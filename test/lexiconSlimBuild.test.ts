import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { slimLexiconJson } from '../vite.config';

const RUNTIME_FIELDS = [
  'id',
  'headword',
  'tier',
  'regex',
  'regex_exclude',
  'change_when',
  'keep_when',
  'how',
  'skip_genres',
  'restore',
  'test_positive',
  'test_negative',
] as const;

const BUILD_ONLY_FIELDS = ['test_detect_pos', 'test_detect_neg', 'regex_detect', 'regex_detect_exclude'] as const;

describe('빌드 어휘 슬림', () => {
  it('검사 실행에 쓰지 않는 시험 필드와 메타를 빼고 실행 필드는 그대로 둔다', () => {
    const code = JSON.stringify({
      meta: { version: 1 },
      entries: [
        {
          id: 'WEB-001',
          headword: '표본',
          tier: 'S3',
          regex: '표본',
          regex_exclude: null,
          change_when: { 일반: '바꿔라' },
          keep_when: { 일반: '둬라' },
          how: { 일반: '이렇게 고쳐라' },
          skip_genres: [],
          restore: false,
          test_positive: '표본이다',
          test_negative: null,
          test_detect_pos: '표본 탐지 예문',
          test_detect_neg: '무관한 문장',
          regex_detect: '표본+',
          regex_detect_exclude: '표본님',
        },
      ],
    });
    const slim = JSON.parse(slimLexiconJson(code)) as { entries: Record<string, unknown>[] };
    expect(Object.keys(slim)).toEqual(['entries']);
    expect(Object.keys(slim.entries[0]).sort()).toEqual([...RUNTIME_FIELDS].sort());
    for (const field of BUILD_ONLY_FIELDS) expect(slim.entries[0]).not.toHaveProperty(field);
    expect(slim.entries[0]['regex']).toBe('표본');
    expect(slim.entries[0]['test_positive']).toBe('표본이다');
  });

  it('실제 어휘 원본을 슬림하면 모든 항목의 실행 필드가 남고 길이가 준다', () => {
    const code = readFileSync(new URL('../third_party/im-not-ai/lexicon.json', import.meta.url), 'utf-8');
    const source = JSON.parse(code) as { entries: Record<string, unknown>[] };
    const slimCode = slimLexiconJson(code);
    const slim = JSON.parse(slimCode) as { entries: Record<string, unknown>[] };
    expect(slim.entries).toHaveLength(source.entries.length);
    expect(slim.entries.map((entry) => entry['id'])).toEqual(source.entries.map((entry) => entry['id']));
    for (const entry of slim.entries) {
      for (const field of RUNTIME_FIELDS) expect(entry).toHaveProperty(field);
      for (const field of BUILD_ONLY_FIELDS) expect(entry).not.toHaveProperty(field);
    }
    expect(Buffer.byteLength(slimCode, 'utf-8')).toBeLessThan(Buffer.byteLength(code, 'utf-8') * 0.8);
  });
});
