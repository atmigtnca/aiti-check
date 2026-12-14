import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('호평이 이어질 것입니다 같은 미래형도 A-40으로 짚음', () => {
  it('"호평이 이어질 것입니다"를 짚는다', () => {
    expect(hits('호평이 이어질 것입니다.', 'A-40')).toHaveLength(1);
  });

  it('"이어질 겁니다"·"이어질 거예요"와 "쾌거를 이룰 것입니다"·"이룰 거예요"를 짚는다', () => {
    expect(hits('호평이 이어질 겁니다.', 'A-40')).toHaveLength(1);
    expect(hits('호평이 이어질 거예요.', 'A-40')).toHaveLength(1);
    expect(hits('쾌거를 이룰 것입니다.', 'A-40')).toHaveLength(1);
    expect(hits('쾌거를 이룰 거예요.', 'A-40')).toHaveLength(1);
    expect(hits('쾌거를 이룰 겁니다.', 'A-40')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('호평이 이어졌습니다.', 'A-40')).toHaveLength(1);
    expect(hits('쾌거를 이루었다.', 'A-40')).toHaveLength(1);
    expect(hits('쾌거를 이루게 될 것입니다.', 'A-40')).toHaveLength(1);
  });

  it('수 있다 문장과 이룰 수 있도록 문장은 짚지 않는다', () => {
    expect(hits('호평이 이어질 수 있다.', 'A-40')).toEqual([]);
    expect(hits('쾌거를 이룰 수 있도록 노력했다.', 'A-40')).toEqual([]);
  });
});
