import { describe, expect, it } from 'vitest';
import { TaxonomyRuleAdapter } from '../src/engine/rules/patternAdapter';
import type { PatternSpec } from '../src/engine/rules/patternSpec';

const good: PatternSpec = {
  id: 'P-good',
  name: '좋은 패턴',
  severity: 'S3',
  prescription: '지운다',
  regex: '아주',
  scope: 'document',
  minCount: 1,
};

describe('패턴 어댑터의 깨진 명세', () => {
  it('명세가 없으면 걸리지 않는 규칙을 만든다', () => {
    for (const spec of [null, undefined, 7, '아주']) {
      const rule = new TaxonomyRuleAdapter(spec as never).toRule();
      expect(rule.find('아주 좋은 글')).toEqual([]);
    }
  });

  it('정규식이 문자열이 아니거나 깨졌으면 걸리지 않는 규칙을 만든다', () => {
    for (const regex of [null, undefined, 7, {}, '(', '[가-']) {
      const rule = new TaxonomyRuleAdapter({ ...good, regex } as never).toRule();
      expect(rule.find('아주 좋은 글')).toEqual([]);
    }
  });

  it('이름과 번호가 깨져도 규칙을 만들 수 있다', () => {
    const rule = new TaxonomyRuleAdapter({ ...good, id: 7, name: null } as never).toRule();
    expect(typeof rule.id).toBe('string');
    expect(typeof rule.name).toBe('string');
    expect(rule.find('아주 좋은 글')).toEqual([{ start: 0, end: 2 }]);
  });

  it('심각도가 셋 중 하나가 아니면 없는 것으로 본다', () => {
    for (const severity of [7, 'S9', null]) {
      const rule = new TaxonomyRuleAdapter({ ...good, severity } as never).toRule();
      expect(rule.severity).toBeUndefined();
    }
    expect(new TaxonomyRuleAdapter(good).toRule().severity).toBe('S3');
  });

  it('제외 장르가 배열이 아니면 빈 목록으로 본다', () => {
    for (const skipGenres of ['보고서', 7, null, {}]) {
      const rule = new TaxonomyRuleAdapter({ ...good, skipGenres } as never).toRule();
      expect(rule.skipGenres).toEqual([]);
    }
    expect(new TaxonomyRuleAdapter({ ...good, skipGenres: ['보고서'] }).toRule().skipGenres).toEqual(['보고서']);
  });

  it('찾을 글이 문자열이 아니면 빈 일치를 준다', () => {
    const rule = new TaxonomyRuleAdapter(good).toRule();
    for (const text of [null, undefined, 7, {}]) {
      expect(rule.find(text as never)).toEqual([]);
    }
  });

  it('빈 일치를 내는 정규식은 빈 스팬을 만들지 않는다', () => {
    const rule = new TaxonomyRuleAdapter({ ...good, regex: '아주*' }).toRule();
    const found = rule.find('좋은 글');
    expect(found.every((m) => m.end > m.start)).toBe(true);
  });

  it('정상 명세의 규칙은 그대로 걸린다', () => {
    const rule = new TaxonomyRuleAdapter(good).toRule();
    expect(rule.id).toBe('P-good');
    expect(rule.name).toBe('좋은 패턴');
    expect(rule.find('아주 좋은 글입니다. 아주 멋집니다.')).toEqual([
      { start: 0, end: 2 },
      { start: 12, end: 14 },
    ]);
  });
});
