import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

describe('막연한 변화·가능성 예고(A-42)의 무게', () => {
  it('메일에서도 수 있으므로를 S1으로 셈', () => {
    const spans = spansOf('예약 없이 이용할 수 있으므로 방문 전에 시간을 확인해 주십시오.', '메일', 'A-42');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
    expect(spans.map((span) => span.weight)).toEqual([6]);
  });

  it('논문에서도 달라질 수 있다고 하면 S1으로 셈', () => {
    const spans = spansOf('표본 구성이 달라질 수 있다.', '논문', 'A-42');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
    expect(spans.map((span) => span.weight)).toEqual([6]);
  });

  it('보고서에서도 달라질 수 있었다고 하면 S1으로 셈', () => {
    const spans = spansOf('수요가 달라질 수 있었다.', '보고서', 'A-42');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
  });

  it('무게가 점수 합계에 그대로 들어감', () => {
    const result = analyze('허가 없이 통관되지 않을 수 있으므로 구매 전에 확인해야 합니다.', '일반');
    expect(result.spans.filter((span) => span.ruleId === 'A-42')).toHaveLength(1);
    expect(result.score.total).toBe(6);
  });

  it('옆자리 자기 정리(A-38)는 S2 무게를 유지함', () => {
    const summary = spansOf('결국 핵심은 속도가 아니라 방향입니다.', '일반', 'A-38');
    expect(summary.map((span) => span.severity)).toEqual(['S2']);
    expect(summary.map((span) => span.weight)).toEqual([2]);
  });
});
