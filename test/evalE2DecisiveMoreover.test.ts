import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('무엇보다도 결정적입니다 같은 종결도 E-2로 짚음', () => {
  it('"무엇보다도 결정적입니다"를 짚는다', () => {
    expect(doubled('무엇보다도 결정적입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다 핵심적입니다"를 짚는다', () => {
    expect(doubled('무엇보다 핵심적입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 본질적입니다"를 짚는다', () => {
    expect(doubled('무엇보다도 본질적입니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 유의미합니다"를 짚는다', () => {
    expect(doubled('무엇보다도 유의미합니다.', 'E-2')).toHaveLength(2);
  });

  it('"무엇보다도 결정적이에요"를 짚는다', () => {
    expect(doubled('무엇보다도 결정적이에요.', 'E-2')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('무엇보다도 중요합니다.', 'E-2')).toHaveLength(2);
    expect(doubled('무엇보다도 필수적입니다.', 'E-2')).toHaveLength(2);
  });

  it('무엇보다가 없는 문장은 짚지 않는다', () => {
    expect(doubled('이 선택이 결정적입니다.', 'E-2')).toEqual([]);
    expect(doubled('무엇보다도 좋은 방법입니다.', 'E-2')).toEqual([]);
  });
});
