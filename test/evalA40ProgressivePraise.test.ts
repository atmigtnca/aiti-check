import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('호응이 이어지고 있습니다 같은 진행형 호평도 A-40으로 짚음', () => {
  it('"호응이 이어지고 있습니다"를 짚는다', () => {
    expect(doubled('호응이 이어지고 있습니다.', 'A-40')).toHaveLength(2);
  });

  it('"찬사가 이어지고 있습니다"를 짚는다', () => {
    expect(doubled('찬사가 이어지고 있습니다.', 'A-40')).toHaveLength(2);
  });

  it('"극찬이 이어지고 있습니다"를 짚는다', () => {
    expect(doubled('극찬이 이어지고 있습니다.', 'A-40')).toHaveLength(2);
  });

  it('"호평이 쏟아지고 있습니다"를 짚는다', () => {
    expect(doubled('호평이 쏟아지고 있습니다.', 'A-40')).toHaveLength(2);
  });

  it('"호응이 빗발치고 있습니다"를 짚는다', () => {
    expect(doubled('호응이 빗발치고 있습니다.', 'A-40')).toHaveLength(2);
  });

  it('"그는 찬사를 받았습니다"를 짚는다', () => {
    expect(doubled('그는 찬사를 받았습니다.', 'A-40')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('호평이 이어질 것입니다.', 'A-40')).toHaveLength(2);
    expect(doubled('찬사가 이어질 것입니다.', 'A-40')).toHaveLength(2);
    expect(doubled('호평이 이어지고 있습니다.', 'A-40')).toHaveLength(2);
  });

  it('박수 명사와 일반 축제는 짚지 않는다', () => {
    expect(doubled('박수가 이어지고 있습니다.', 'A-40')).toEqual([]);
    expect(doubled('지역 축제가 이어지고 있습니다.', 'A-40')).toEqual([]);
  });
});
