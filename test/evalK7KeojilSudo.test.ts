import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('중요성이 커질 수도 있을 것입니다 같은 완곡형도 K-7로 짚음', () => {
  it('"중요성이 커질 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('중요성이 커질 수도 있을 것입니다.', 'K-7')).toHaveLength(2);
  });

  it('"필요성이 커질 수도 있을 겁니다"와 "중요도가 커질 수도 있을 거예요"도 짚는다', () => {
    expect(doubled('필요성이 커질 수도 있을 겁니다.', 'K-7')).toHaveLength(2);
    expect(doubled('중요도가 커질 수도 있을 거예요.', 'K-7')).toHaveLength(2);
  });

  it('"커질 수 있을 것입니다"는 종전대로 짚는다', () => {
    expect(doubled('필요성이 커질 수 있을 것입니다.', 'K-7')).toHaveLength(2);
  });

  it('평서 가능형과 다른 주어는 짚지 않는다', () => {
    expect(doubled('필요성이 커질 수도 있습니다.', 'K-7')).toEqual([]);
    expect(doubled('수요가 커질 수도 있을 것입니다.', 'K-7')).toEqual([]);
  });
});
