import { describe, expect, it } from 'vitest';
import {
  lexiconEntries,
  loadLexiconRules,
  parseLexiconEntries,
  validateLexiconEntry,
} from '../src/engine/rules/lexiconAdapter';

const good = lexiconEntries[0]!;

const corrupted = (patch: Record<string, unknown>): Record<string, unknown> => ({ ...good, ...patch });

describe('lexicon 원본 검증', () => {
  it('실제 원본 197개 항목을 모두 통과하고 규칙 197개를 만든다', () => {
    expect(parseLexiconEntries({ entries: lexiconEntries })).toHaveLength(197);
    expect(loadLexiconRules()).toHaveLength(197);
    expect(validateLexiconEntry(good).id).toBe(good.id);
  });

  it('빈 정규식은 항목과 필드를 이름으로 짚어 거절한다', () => {
    expect(() => validateLexiconEntry(corrupted({ regex: '' }))).toThrow(`항목 ${good.id}의 regex가 잘못됐다`);
    expect(() => loadLexiconRules([corrupted({ regex: undefined })])).toThrow(`항목 ${good.id}의 regex가 잘못됐다`);
  });

  it('컴퓨터가 읽을 수 없는 정규식은 정규식 오류로 거절한다', () => {
    expect(() => validateLexiconEntry(corrupted({ regex: '(' }))).toThrow(`항목 ${good.id}의 regex 정규식이 잘못됐다`);
    expect(() => validateLexiconEntry(corrupted({ regex_exclude: '[' }))).toThrow(
      `항목 ${good.id}의 regex_exclude 정규식이 잘못됐다`,
    );
  });

  it('등급·처방·건너뛸 장르·복원 표지가 어긋나면 필드별로 거절한다', () => {
    expect(() => validateLexiconEntry(corrupted({ tier: 3 }))).toThrow(`항목 ${good.id}의 tier가 잘못됐다`);
    expect(() => validateLexiconEntry(corrupted({ tier: '없는 등급' }))).toThrow(`항목 ${good.id}의 tier가 잘못됐다`);
    expect(() => validateLexiconEntry(corrupted({ how: undefined }))).toThrow(`항목 ${good.id}의 how가 잘못됐다`);
    expect(() => validateLexiconEntry(corrupted({ change_when: { 일반: 3 } }))).toThrow(
      `항목 ${good.id}의 change_when가 잘못됐다`,
    );
    expect(() => validateLexiconEntry(corrupted({ skip_genres: undefined }))).toThrow(
      `항목 ${good.id}의 skip_genres가 잘못됐다`,
    );
    expect(() => validateLexiconEntry(corrupted({ skip_genres: ['없는 장르'] }))).toThrow(
      `항목 ${good.id}의 skip_genres가 잘못됐다`,
    );
    expect(() => validateLexiconEntry(corrupted({ restore: '예' }))).toThrow(`항목 ${good.id}의 restore가 잘못됐다`);
  });

  it('항목이 객체가 아니거나 목록이 배열이 아니면 거절한다', () => {
    expect(() => validateLexiconEntry(null)).toThrow('lexicon 항목이 객체가 아니다');
    expect(() => parseLexiconEntries({})).toThrow('lexicon entries가 배열이 아니다');
    expect(() => parseLexiconEntries(null)).toThrow('lexicon entries가 배열이 아니다');
  });
});
