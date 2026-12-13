import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { foldPoliteEndings } from '../src/engine/rules/politeFold';
import { POLITE_AI_PROSE, POLITE_HUMAN_PROSE } from './politeCorpus';

const POLITE_CASES: readonly (readonly [string, string])[] = [
  ['꾸준히 하는 것이 중요합니다.', 'E-2'],
  ['점검을 공유하는 것이 필요합니다.', 'E-2'],
  ['이 방법이 효과적입니다.', 'E-1'],
  ['접근이 필요합니다.', 'E-3'],
  ['대책이 필요합니다.', 'E-3'],
  ['목표를 세우는 것이 필수적입니다.', 'E-2'],
  ['결론적으로 투자가 필요합니다.', 'E-3'],
  ['라고 할 수 있습니다.', 'D-1'],
  ['이 정책은 성과가 분명합니다.', 'A-22'],
];

describe('합니다체 활용형 검사', () => {
  it('합니다체로 쓴 AI 문장을 같은 규칙으로 짚는다', () => {
    for (const [text, ruleId] of POLITE_CASES) {
      const ids = analyze(text).spans.map((span) => span.ruleId);
      expect(ids, text).toContain(ruleId);
    }
  });

  it('접힌 활용형이 잘리지 않은 낱말을 가리킨다', () => {
    const text = '꾸준히 하는 것이 중요합니다.';
    const span = analyze(text).spans.find((candidate) => candidate.ruleId === 'E-2');
    expect(span?.text).toBe('것이 중요합니다');
    expect(text.slice(span!.start, span!.end)).toBe('것이 중요합니다');
  });

  it('합니다체 지적마다 온전한 활용형으로 끝난다', () => {
    const clipped = POLITE_CASES.flatMap(([text]) => analyze(text).spans)
      .map((span) => span.text)
      .filter((text) => /[합입됩]$/.test(text));
    expect(clipped).toEqual([]);
  });

  it('원문과 접힌 글에서 같은 구간이 걸려도 한 번만 센다', () => {
    const text = '이룰 수 있습니다. 가질 수 있습니다. 줄 수 있습니다. 볼 수 있습니다.';
    const spans = analyze(text).spans.filter((span) => span.ruleId === 'A-10');
    expect(spans).toHaveLength(4);
  });

  it('사람이 쓴 합니다체 문장에는 규칙이 걸리지 않는다', () => {
    const spans = POLITE_HUMAN_PROSE.flatMap((text) => analyze(text).spans);
    expect(spans.map((span) => `${span.ruleId}:${span.text}`)).toEqual([]);
  });

  it('합니다체 AI 표본에서 걸린 곳을 찾는 글이 늘어난다', () => {
    const caught = POLITE_AI_PROSE.filter((text) => analyze(text).spans.length > 0);
    expect(caught).toHaveLength(10);
  });

  it('접기 규칙은 합니다·됩니다·입니다·습니다만 바꾼다', () => {
    expect(foldPoliteEndings('중요합니다')).toBe('중요하다');
    expect(foldPoliteEndings('확정됩니다')).toBe('확정되다');
    expect(foldPoliteEndings('책입니다')).toBe('책이다');
    expect(foldPoliteEndings('좋습니다')).toBe('좋다');
    expect(foldPoliteEndings('아닙니다')).toBe('아니다');
    expect(foldPoliteEndings('합리적입니다')).toBe('합리적이다');
    expect(foldPoliteEndings('영수증과 연필')).toBe('영수증과 연필');
  });
});
