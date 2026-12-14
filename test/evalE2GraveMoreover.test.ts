import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('무엇보다도 중대합니다 같은 종결도 E-2로 짚음', () => {
  it('"무엇보다도 중대합니다"를 짚는다', () => {
    expect(doubled('무엇보다도 중대합니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다 중대하다"를 짚는다', () => {
    expect(doubled('무엇보다 중대하다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 막중합니다"를 짚는다', () => {
    expect(doubled('무엇보다도 막중합니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 절실합니다"를 짚는다', () => {
    expect(doubled('무엇보다도 절실합니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 중대해요"를 짚는다', () => {
    expect(doubled('무엇보다도 중대해요.', 'E-2')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('무엇보다도 결정적입니다.', 'E-2')).toHaveLength(2);
    expect(doubled('무엇보다도 중요합니다.', 'E-2')).toHaveLength(2);
  });

  it('무엇보다가 없는 문장은 짚지 않는다', () => {
    expect(doubled('이 결정이 중대합니다.', 'E-2')).toEqual([]);
    expect(doubled('막중한 책임이 따릅니다.', 'E-2')).toEqual([]);
    expect(doubled('절실한 마음으로 임합니다.', 'E-2')).toEqual([]);
  });
});
