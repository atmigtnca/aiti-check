import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

const FOUR = '사회적 거리두기를 실천합니다. 사회적 갈등을 줄이겠습니다. 세계적 확산을 막겠습니다. 단계적 일상회복을 준비합니다.';
const FIVE = `${FOUR} 선제적 확보를 서두릅니다.`;
const TWO = '사회적 합의를 이루겠습니다. 세계적 확산을 막겠습니다.';

describe('적기 복합어 연쇄는 문서당 첫 적중 두 개만 센다', () => {
  it('일반에서 네 번 걸려도 첫 적중 두 개만 남고 첫 문장의 표현부터 순서대로다', () => {
    const hits = hitsOf(FOUR, '일반', 'F-5');
    expect(hits).toHaveLength(2);
    expect(hits[0]).toContain('사회적 거리두기');
    expect(hits[1]).toContain('사회적 갈등');
  });

  it('논문에서도 네 번 걸려도 첫 적중 두 개만 남는다', () => {
    expect(hitsOf(FOUR, '논문', 'F-5')).toHaveLength(2);
  });

  it('메일에서는 다섯 번 걸려 문턱을 넘겨도 첫 적중 두 개만 남는다', () => {
    expect(hitsOf(FIVE, '메일', 'F-5')).toHaveLength(2);
  });

  it('두 번이면 문턱에 못 미쳐 여전히 걸리지 않는다', () => {
    expect(hitsOf(TWO, '일반', 'F-5')).toEqual([]);
    expect(hitsOf(TWO, '논문', 'F-5')).toEqual([]);
  });

  it('상한이 없는 다른 패턴은 여전히 여러 번 센다', () => {
    const text = '그는 책을 읽고, 글을 쓰고, 그림을 그리고, 음악을 듣고, 운동을 하고, 요리를 한다.';
    expect(hitsOf(text, '일반', 'C-11').length).toBeGreaterThan(1);
  });
});
