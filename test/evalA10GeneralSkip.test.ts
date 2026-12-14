import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

const FOUR = '신청할 수 있다. 확인할 수 있다. 이용할 수 있다. 예약할 수 있다.';

describe('일반에서 할 수 있다 반복을 세지 않음', () => {
  it('일반에서는 네 번이어도 걸리지 않는다', () => {
    expect(hitsOf(FOUR, '일반', 'A-10')).toEqual([]);
  });

  it('보고서와 메일과 논문에서는 네 번이면 걸린다', () => {
    expect(hitsOf(FOUR, '보고서', 'A-10')).toHaveLength(4);
    expect(hitsOf(FOUR, '메일', 'A-10')).toHaveLength(4);
    expect(hitsOf(FOUR, '논문', 'A-10')).toHaveLength(4);
  });
});
