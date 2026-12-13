import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

describe('"할 것으로 기대된다" 전망 공식의 무게', () => {
  it('일반에서 한 번이면 S1으로 셈', () => {
    const spans = spansOf('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '일반', 'A-30');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
    expect(spans.map((span) => span.weight)).toEqual([3]);
  });

  it('메일에서도 한 번이면 S1으로 셈', () => {
    const spans = spansOf('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '메일', 'A-30');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
  });

  it('보고서와 논문에서는 여전히 짚지 않음', () => {
    expect(spansOf('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '보고서', 'A-30')).toHaveLength(0);
    expect(spansOf('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '논문', 'A-30')).toHaveLength(0);
  });
});
