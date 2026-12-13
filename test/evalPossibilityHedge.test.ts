import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

describe('막연한 변화·가능성 예고(A-42)', () => {
  it('달라질 수 있다고 하면 S1으로 셈', () => {
    const spans = spansOf('이번 개정으로 지원 조건이 달라질 수 있습니다.', '일반', 'A-42');
    expect(spans.map((span) => span.severity)).toEqual(['S1']);
    expect(spans.map((span) => span.weight)).toEqual([5]);
  });

  it('달라질 수 있었다고 하면 S1으로 셈', () => {
    const spans = spansOf('영화가 만들어지는 방식에 따라 느낌이 달라질 수 있었다.', '일반', 'A-42');
    expect(spans).toHaveLength(1);
    expect(spans[0].severity).toBe('S1');
  });

  it('달라질 수 있고로 이으면 S1으로 셈', () => {
    const spans = spansOf('기준이 달라질 수 있고 금액도 조정될 수 있습니다.', '일반', 'A-42');
    expect(spans).toHaveLength(1);
    expect(spans[0].severity).toBe('S1');
  });

  it('수 있으므로로 이유를 이으면 S1으로 셈', () => {
    const spans = spansOf('허가 없이 통관되지 않을 수 있으므로 구매 전에 확인해야 합니다.', '일반', 'A-42');
    expect(spans).toHaveLength(1);
    expect(spans[0].severity).toBe('S1');
  });

  it('구체적으로 달라졌다고 하면 세지 않음', () => {
    expect(spansOf('요금이 월 10만원에서 30만원으로 달라졌습니다. 달라진 수치는 표에 있습니다.', '일반', 'A-42')).toHaveLength(0);
  });

  it('할 수 있다만으로는 세지 않음', () => {
    expect(spansOf('신청서를 내면 누구나 확인할 수 있습니다. 수 있도록 안내문을 붙였습니다.', '일반', 'A-42')).toHaveLength(0);
  });

  it('옆자리 규칙은 종전 무게를 유지함', () => {
    const foundation = spansOf('이 사업은 미래를 위한 초석이 될 것입니다.', '일반', 'A-35');
    expect(foundation.map((span) => span.severity)).toEqual(['S1']);
    const slogan = spansOf('새로운 시대가 열리고 있습니다.', '일반', 'A-37');
    expect(slogan.map((span) => span.severity)).toEqual(['S2']);
  });
});
