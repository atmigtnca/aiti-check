import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function doubled(text: string, ruleId: string): string[] {
  return hits(`${text} ${text}`, ruleId);
}

describe('무엇보다도 필수적입니다 같은 종결도 E-2로 짚음', () => {
  it('"무엇보다도 필수적입니다"를 짚는다', () => {
    expect(doubled('무엇보다도 필수적입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다 필수적입니다"와 "무엇보다도 필수적이에요"를 짚는다', () => {
    expect(doubled('무엇보다 필수적입니다.', 'E-2')).toHaveLength(2);
    expect(doubled('무엇보다도 필수적이에요.', 'E-2')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('무엇보다도 중요합니다.', 'E-2')).toHaveLength(2);
    expect(doubled('무엇보다도 바람직합니다.', 'E-2')).toHaveLength(2);
  });

  it('무엇보다 없는 필수적 문장은 짚지 않는다', () => {
    expect(doubled('이 절차는 필수적이다.', 'E-2')).toEqual([]);
  });
});
