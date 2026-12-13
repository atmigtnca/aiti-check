import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

describe('"그치지 않는다" 범위 확장의 무게', () => {
  it('범위 확장 마무리를 한 번이면 S1으로 셈', () => {
    const spans = spansOf('이 제안은 단순한 모방에 그치지 않는다.', '일반', 'A-28');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
    expect(spans.map((span) => span.weight)).toEqual([3]);
  });

  it('쉼표로 잇는 범위 확장도 한 번이면 S1으로 셈', () => {
    const spans = spansOf('이론에 그치지 않고, 직접 위성을 만들고 검증했다.', '보고서', 'A-28');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
  });

  it('실제로 멈춤을 적은 문장은 여전히 A-28로 짚지 않음', () => {
    expect(spansOf('그는 그치지 않고 달렸다. 결승선이 보였다.', '일반', 'A-28')).toHaveLength(0);
    expect(spansOf('지원에 그치지 않고 자립을 돕는 프로그램을 만들었다.', '일반', 'A-28')).toHaveLength(0);
    expect(spansOf('이론에 그치지 않고 직접 위성을 만들고 검증했다.', '일반', 'A-28')).toHaveLength(0);
  });

  it('옆자리 규칙은 종전 무게를 유지함', () => {
    const expectation = spansOf('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '일반', 'A-30');
    expect(expectation.map((span) => span.severity)).toEqual(['S2']);
    const abstract = spansOf('중장기 물류 효율을 제고하는 동시에 처우를 개선한다.', '보고서', 'E-11');
    expect(abstract.map((span) => span.severity)).toEqual(['S2']);
  });
});
