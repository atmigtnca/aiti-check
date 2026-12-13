import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { spanWeight } from '../src/engine/score';

describe('S1 표지의 무게', () => {
  it('S1 스팬 하나를 다섯으로 셈', () => {
    expect(spanWeight({ source: 'pattern', severity: 'S1' })).toBe(5);
  });

  it('한 번 걸린 S1 전망 공식도 다섯으로 셈', () => {
    const result = analyze('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '일반');
    const spans = result.spans.filter((span) => span.ruleId === 'A-30');
    expect(spans.map((span) => span.weight)).toEqual([5]);
    expect(result.score.total).toBeGreaterThanOrEqual(5);
  });

  it('같은 길이에서 S1 하나가 S2 하나보다 점수를 높게 냄', () => {
    const s1 = spanWeight({ source: 'pattern', severity: 'S1' });
    const s2 = spanWeight({ source: 'pattern', severity: 'S2' });
    expect(s1).toBeGreaterThan(s2);
    expect(s1).toBe(5);
    expect(s2).toBe(2);
  });
});
