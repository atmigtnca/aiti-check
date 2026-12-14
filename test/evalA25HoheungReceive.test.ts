import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('뜨거운 호응을 받고 있습니다 같은 호응 수령형도 A-25로 짚음', () => {
  it('"뜨거운 호응을 받고 있습니다"를 짚는다', () => {
    expect(doubled('뜨거운 호응을 받고 있습니다.', 'A-25')).toHaveLength(2);
  });

  it('"호응을 받고 있습니다"를 짚는다', () => {
    expect(doubled('호응을 받고 있습니다.', 'A-25')).toHaveLength(2);
  });

  it('"호응을 받을 것입니다"를 짚는다', () => {
    expect(doubled('호응을 받을 것입니다.', 'A-25')).toHaveLength(2);
  });

  it('"호응을 받았습니다"를 짚는다', () => {
    expect(doubled('호응을 받았습니다.', 'A-25')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('관심을 받을 것입니다.', 'A-25')).toHaveLength(2);
    expect(doubled('주목을 받고 있습니다.', 'A-25')).toHaveLength(2);
  });

  it('받지 않는 문장은 짚지 않는다', () => {
    expect(doubled('그는 호응을 얻기 위해 노력했습니다.', 'A-25')).toEqual([]);
  });
});
