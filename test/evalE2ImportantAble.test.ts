import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('무엇보다도 중요할 수 있을 것입니다 같은 미래형도 E-2로 짚음', () => {
  it('"무엇보다도 중요할 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('무엇보다도 중요할 수 있을 것입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 중요할 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('무엇보다도 중요할 수 있을 겁니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다 중요해질 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('무엇보다 중요해질 수 있을 것입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 필요할 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('무엇보다도 필요할 수 있을 것입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 바람직할 수 있을 거예요"를 짚는다', () => {
    expect(doubled('무엇보다도 바람직할 수 있을 거예요.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 중요해질 것입니다"를 짚는다', () => {
    expect(doubled('무엇보다도 중요해질 것입니다.', 'E-2')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('무엇보다도 중요합니다.', 'E-2')).toHaveLength(2);
    expect(doubled('무엇보다도 필수적입니다.', 'E-2')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('자료를 중요하게 다뤘습니다.', 'E-2')).toEqual([]);
    expect(doubled('무엇보다도 중요할 수 있습니다.', 'E-2')).toEqual([]);
    expect(doubled('중요할 수 있을 것입니다.', 'E-2')).toEqual([]);
  });
});
