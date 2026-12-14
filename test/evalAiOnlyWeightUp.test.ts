import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

describe('사람 글에 안 걸린 상투구 무게 인상', () => {
  it('막연한 변화 예고는 한 번이면 S1으로 셈', () => {
    const spans = analyze('이번 개정으로 지원 조건이 달라질 수 있습니다.', '일반').spans.filter((span) => span.ruleId === 'A-42');
    expect(spans.map((span) => [span.severity, span.weight])).toEqual([['S1', 6]]);
  });

  it('메일 호명 나열 예식은 한 번이면 S1으로 셈', () => {
    const spans = analyze('관계자 여러분께 안내드립니다. 최근 일부 차량에서 화재가 발생했습니다.', '메일').spans.filter((span) => span.ruleId === 'A-41');
    expect(spans.map((span) => [span.severity, span.weight])).toEqual([['S1', 6]]);
  });

  it('갈래는 강한 티어로 한 번에 4점 셈', () => {
    const result = analyze('이야기는 크게 두 갈래로 나뉜다.', '보고서');
    const spans = result.spans.filter((span) => span.ruleId === 'INJ-09');
    expect(spans.map((span) => [span.tier, span.weight])).toEqual([['strong', 4]]);
    expect(result.score.total).toBe(4);
  });

  it('버팀목은 강한 티어로 한 번에 4점 셈', () => {
    const spans = analyze('그는 국가 경제의 버팀목이다.', '보고서').spans.filter((span) => span.ruleId === 'X-15');
    expect(spans.map((span) => [span.tier, span.weight])).toEqual([['strong', 4]]);
  });

  it('옆자리 패턴 규칙은 종전 무게를 유지함', () => {
    const slogan = analyze('새로운 시대가 열리고 있습니다.', '일반').spans.filter((span) => span.ruleId === 'A-37');
    expect(slogan.map((span) => [span.severity, span.weight])).toEqual([['S2', 2]]);
  });
});
