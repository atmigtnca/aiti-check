import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

describe('메일 인사말 마무리(A-37)의 예식 갈래', () => {
  it('진심으로 기원합니다를 한 번이면 S2로 셈', () => {
    const spans = spansOf('가정에 건강과 행복이 가득하시기를 진심으로 기원합니다.', '메일', 'A-37');
    expect(spans.map((span) => span.severity)).toEqual(['S2']);
    expect(spans.map((span) => span.weight)).toEqual([2]);
  });

  it('새해 복 많이 받으십시오를 S2로 셈', () => {
    const spans = spansOf('새해 복 많이 받으십시오.', '메일', 'A-37');
    expect(spans).toHaveLength(1);
    expect(spans[0].severity).toBe('S2');
  });

  it('깊이 감사드립니다를 S2로 셈', () => {
    const spans = spansOf('자료를 준비해 주신 모든 분께 깊이 감사드립니다.', '메일', 'A-37');
    expect(spans).toHaveLength(1);
    expect(spans[0].severity).toBe('S2');
  });

  it('기원합니다 뒤에 감사합니다로 끝내는 쌍을 S2로 셈', () => {
    const spans = spansOf('여러분의 가정에 평안과 행복이 가득하시기를 기원합니다. 감사합니다.', '메일', 'A-37');
    expect(spans.map((span) => span.severity)).toContain('S2');
  });

  it('인사말 마무리가 두 번이면 둘 다 S1으로 셈', () => {
    const spans = spansOf('새해 복 많이 받으십시오. 가정에 건강과 평안이 함께하기를 진심으로 기원합니다.', '메일', 'A-37');
    expect(spans.map((span) => span.severity)).toEqual(['S1', 'S1']);
    expect(spans.map((span) => span.weight)).toEqual([3, 3]);
  });

  it('받으시고·기원합니다 단독·감사드립니다 단독은 세지 않음', () => {
    expect(spansOf('새해 복 많이 받으시고 무엇보다 건강하시기를 기원합니다.', '메일', 'A-37')).toHaveLength(0);
    expect(spansOf('여러분의 노고에 진심으로 감사드립니다.', '메일', 'A-37')).toHaveLength(0);
  });

  it('옆자리 막연한 예고(A-42)는 종전 무게를 유지함', () => {
    const hedge = spansOf('이번 개정으로 지원 조건이 달라질 수 있습니다.', '일반', 'A-42');
    expect(hedge.map((span) => span.severity)).toEqual(['S2']);
  });
});
