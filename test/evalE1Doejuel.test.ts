import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('도움이 돼 줄 것입니다 같은 축약형도 E-1로 짚음', () => {
  it('"도움이 돼 줄 것입니다"를 짚는다', () => {
    expect(doubled('도움이 돼 줄 것입니다.', 'E-1')).toHaveLength(2);
  });

  it('"도움이 돼 줄 겁니다"를 짚는다', () => {
    expect(doubled('도움이 돼 줄 겁니다.', 'E-1')).toHaveLength(2);
  });

  it('"도움이 돼 줄 거예요"를 짚는다', () => {
    expect(doubled('도움이 돼 줄 거예요.', 'E-1')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('도움이 되어 줄 것입니다.', 'E-1')).toHaveLength(2);
    expect(doubled('도움이 될 것입니다.', 'E-1')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('자료가 돼 줄 것입니다.', 'E-1')).toEqual([]);
    expect(doubled('도움이 돼 줄 수 있습니다.', 'E-1')).toEqual([]);
  });
});
