import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('주목을 받을 수 있습니다 같은 평서 가능형도 A-25로 짚음', () => {
  it('"주목을 받을 수 있습니다"를 짚는다', () => {
    expect(doubled('이 제품은 많은 주목을 받을 수 있습니다.', 'A-25')).toHaveLength(2);
  });

  it('"호응을 받을 수 있습니다"를 짚는다', () => {
    expect(doubled('이 제품은 뜨거운 호응을 받을 수 있습니다.', 'A-25')).toHaveLength(2);
  });

  it('"관심을 받을 수 있다"를 짚는다', () => {
    expect(doubled('이 제품은 꾸준한 관심을 받을 수 있다.', 'A-25')).toHaveLength(2);
  });

  it('"주목을 받게 될 것입니다"를 짚는다', () => {
    expect(doubled('이 제품은 주목을 받게 될 것입니다.', 'A-25')).toHaveLength(2);
  });

  it('"호평을 받게 될 겁니다"를 짚는다', () => {
    expect(doubled('이 제품은 호평을 받게 될 겁니다.', 'A-25')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이 제품은 주목을 받고 있습니다.', 'A-25')).toHaveLength(2);
    expect(doubled('이 제품은 호평을 받을 수도 있을 것입니다.', 'A-25')).toHaveLength(2);
  });

  it('명사가 없는 받을 수 있습니다는 짚지 않는다', () => {
    expect(doubled('안내를 받을 수 있습니다.', 'A-25')).toEqual([]);
    expect(doubled('자료를 받을 수 있습니다.', 'A-25')).toEqual([]);
  });
});
