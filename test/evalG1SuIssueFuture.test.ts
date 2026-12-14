import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

const boil = '이 결과는 것으로 보일 수 있을 것입니다.';
const judged = '이 결과는 것으로 여겨질 수 있을 것입니다.';
const decided = '이 결과는 것으로 판단될 수 있을 것입니다.';

describe('것으로 보일 수 있을 것입니다 같은 완곡형도 G-1로 짚음', () => {
  it('"것으로 보일 수 있을 것입니다" 세 문장을 짚는다', () => {
    expect(hits(`${boil} ${boil} ${boil}`, 'G-1')).toHaveLength(3);
  });

  it('"것으로 여겨질 수 있을 것입니다"와 "것으로 판단될 수 있을 것입니다" 세 문장을 짚는다', () => {
    expect(hits(`${judged} ${judged} ${judged}`, 'G-1')).toHaveLength(3);
    expect(hits(`${decided} ${decided} ${decided}`, 'G-1')).toHaveLength(3);
  });

  it('"것으로 보일 수 있을 겁니다" 세 문장을 짚는다', () => {
    const soon = '이 결과는 것으로 보일 수 있을 겁니다.';
    expect(hits(`${soon} ${soon} ${soon}`, 'G-1')).toHaveLength(3);
  });

  it('종전 형태는 그대로 짚는다', () => {
    const old = '이 결과는 것으로 보일 것입니다.';
    expect(hits(`${old} ${old} ${old}`, 'G-1')).toHaveLength(3);
  });

  it('한 문장만으로는 짚지 않는다', () => {
    expect(hits(boil, 'G-1')).toEqual([]);
  });
});
