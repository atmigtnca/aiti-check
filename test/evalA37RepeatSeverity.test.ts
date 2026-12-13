import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

describe('구호·예식 마무리(A-37)의 횟수 조건 무게', () => {
  it('구호 마무리를 한 번이면 S2로 셈', () => {
    const spans = spansOf('새로운 시대가 열리고 있습니다.', '일반', 'A-37');
    expect(spans.map((span) => span.severity)).toEqual(['S2']);
    expect(spans.map((span) => span.weight)).toEqual([2]);
  });

  it('예식 마무리를 한 번이면 S2로 셈', () => {
    const spans = spansOf('말씀을 드리고자 합니다.', '메일', 'A-37');
    expect(spans.map((span) => span.severity)).toEqual(['S2']);
    expect(spans.map((span) => span.weight)).toEqual([2]);
  });

  it('구호·예식 마무리가 두 번이면 둘 다 S1으로 셈', () => {
    const spans = spansOf('말씀을 드리고자 합니다. 간곡히 당부드립니다.', '메일', 'A-37');
    expect(spans.map((span) => span.severity)).toEqual(['S1', 'S1']);
    expect(spans.map((span) => span.weight)).toEqual([5, 5]);
  });

  it('구호 마무리가 세 번이면 S1으로 셈', () => {
    const spans = spansOf('새로운 시대가 열리고 있습니다. 변화의 시작입니다. 한 걸음 더 나아가야 할 때입니다.', '일반', 'A-37');
    expect(spans).toHaveLength(3);
    expect(spans.map((span) => span.severity)).toEqual(['S1', 'S1', 'S1']);
  });

  it('옆자리 규칙은 종전 무게를 유지함', () => {
    const foundation = spansOf('이 사업은 미래를 위한 초석이 될 것입니다.', '일반', 'A-35');
    expect(foundation.map((span) => span.severity)).toEqual(['S1']);
    const summary = spansOf('결국 핵심은 속도가 아니라 방향입니다.', '일반', 'A-38');
    expect(summary.map((span) => span.severity)).toEqual(['S2']);
  });
});
