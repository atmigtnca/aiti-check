import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('찬사가 이어질 것입니다 같은 호평 명사도 A-40으로 짚음', () => {
  it('"찬사가 이어질 것입니다"를 짚는다', () => {
    expect(doubled('찬사가 이어질 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"극찬이 이어질 겁니다"를 짚는다', () => {
    expect(doubled('극찬이 이어질 겁니다.', 'A-40')).toHaveLength(2);
  });

  it('"호평이 쏟아질 것입니다"를 짚는다', () => {
    expect(doubled('호평이 쏟아질 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"찬사가 쏟아질 겁니다"를 짚는다', () => {
    expect(doubled('찬사가 쏟아질 겁니다.', 'A-40')).toHaveLength(2);
  });

  it('"극찬이 쏟아질 거예요"를 짚는다', () => {
    expect(doubled('극찬이 쏟아질 거예요.', 'A-40')).toHaveLength(2);
  });

  it('"호평이 빗발칠 것입니다"를 짚는다', () => {
    expect(doubled('호평이 빗발칠 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"찬사가 이어질 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('찬사가 이어질 수 있을 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('호평이 이어질 것입니다.', 'A-40')).toHaveLength(2);
    expect(doubled('호평이 이어졌다.', 'A-40')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('찬사가 쏟아졌습니다.', 'A-40')).toEqual([]);
    expect(doubled('극찬을 아끼지 않았습니다.', 'A-40')).toEqual([]);
  });
});
