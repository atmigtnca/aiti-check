import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('필요성이 높아질 수 있을 것입니다 같은 미래형도 K-7로 짚음', () => {
  it('"필요성이 높아질 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('필요성이 높아질 수 있을 것입니다.', 'K-7')).toHaveLength(2);
  });

  it('"중요도가 높아질 수 있을 거예요"를 짚는다', () => {
    expect(doubled('중요도가 높아질 수 있을 거예요.', 'K-7')).toHaveLength(2);
  });

  it('"필요성이 커질 것입니다"를 짚는다', () => {
    expect(doubled('필요성이 커질 것입니다.', 'K-7')).toHaveLength(2);
  });

  it('"중요성이 커질 겁니다"를 짚는다', () => {
    expect(doubled('중요성이 커질 겁니다.', 'K-7')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('필요성이 높아질 것입니다.', 'K-7')).toHaveLength(2);
    expect(doubled('필요성이 부각될 겁니다.', 'K-7')).toHaveLength(2);
  });

  it('다른 주어의 사실 전망은 짚지 않는다', () => {
    expect(doubled('수요가 커질 것입니다.', 'K-7')).toEqual([]);
    expect(doubled('필요성이 커질 수 있습니다.', 'K-7')).toEqual([]);
  });
});
