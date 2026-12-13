import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

const FOUR = '사회적 거리두기를 실천합니다. 사회적 갈등을 줄이겠습니다. 세계적 확산을 막겠습니다. 단계적 일상회복을 준비합니다.';
const FIVE = `${FOUR} 선제적 확보를 서두릅니다.`;

describe('메일에서 적기 복합어의 최소 횟수 문턱', () => {
  it('메일에서는 네 번이면 걸리지 않고 다섯 번이면 걸린다', () => {
    expect(hitsOf(FOUR, '메일', 'F-5')).toEqual([]);
    expect(hitsOf(FIVE, '메일', 'F-5')).toHaveLength(5);
  });

  it('일반과 논문에서는 네 번이면 여전히 걸린다', () => {
    expect(hitsOf(FOUR, '일반', 'F-5')).toHaveLength(4);
    expect(hitsOf(FOUR, '논문', 'F-5')).toHaveLength(4);
  });

  it('메일에서는 세 번이면 걸리지 않고 일반에서는 걸린다', () => {
    const three = '사회적 합의를 이루겠습니다. 사회적 갈등을 줄이겠습니다. 세계적 확산을 막겠습니다.';
    expect(hitsOf(three, '메일', 'F-5')).toEqual([]);
    expect(hitsOf(three, '일반', 'F-5')).toHaveLength(3);
  });
});
