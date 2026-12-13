import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

const A26_SINGLE = '향후에는 인력을 늘릴 계획입니다. 일정은 그대로 둔다.';
const A26_DOUBLE = '향후에는 인력을 늘릴 계획입니다. 앞으로도 수요가 늘 것으로 기대됩니다. 일정은 그대로 둔다.';
const E9_SINGLE = '수요 증가는 가격 인상으로 이어질 수 있다. 일정은 그대로 둔다.';
const E9_DOUBLE = '수요 증가는 가격 인상으로 이어질 수 있다. 인력 확대는 생산량 증가로 이어질 수 있다. 일정은 그대로 둔다.';

describe('성과 전망 마무리와 파급 전망의 장르별 문턱', () => {
  it('보고서에서는 성과 전망 마무리가 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(A26_SINGLE, '보고서', 'A-26')).toEqual([]);
    expect(hitsOf(A26_DOUBLE, '보고서', 'A-26')).toHaveLength(2);
  });

  it('일반에서는 성과 전망 마무리가 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(A26_SINGLE, '일반', 'A-26')).toEqual([]);
    expect(hitsOf(A26_DOUBLE, '일반', 'A-26')).toHaveLength(2);
  });

  it('메일에서는 성과 전망 마무리가 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(A26_SINGLE, '메일', 'A-26')).toEqual([]);
    expect(hitsOf(A26_DOUBLE, '메일', 'A-26')).toHaveLength(2);
  });

  it('성과 전망 마무리 단발은 논문에서는 여전히 걸린다', () => {
    expect(hitsOf(A26_SINGLE, '논문', 'A-26')).toHaveLength(1);
  });

  it('일반에서는 파급 전망이 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(E9_SINGLE, '일반', 'E-9')).toEqual([]);
    expect(hitsOf(E9_DOUBLE, '일반', 'E-9')).toHaveLength(2);
  });

  it('파급 전망 단발은 보고서에서는 여전히 걸린다', () => {
    expect(hitsOf(E9_SINGLE, '보고서', 'E-9')).toHaveLength(1);
  });
});
