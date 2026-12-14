import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('선택지가 아닐 수도 있을 것입니다 같은 완곡형도 A-33으로 짚음', () => {
  it('"이제는 선택지가 아닐 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('이제는 선택지가 아닐 수도 있을 것입니다.', 'A-33')).toHaveLength(2);
  });

  it('"더는 선택지가 아닐 수도 있을 것입니다"와 "더 이상 선택이 아닐 수도 있을 겁니다"를 짚는다', () => {
    expect(doubled('더는 선택지가 아닐 수도 있을 것입니다.', 'A-33')).toHaveLength(2);
    expect(doubled('더 이상 선택이 아닐 수도 있을 겁니다.', 'A-33')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이제는 선택지가 아닐 수 있을 것입니다.', 'A-33')).toHaveLength(2);
    expect(doubled('더 이상 선택지가 아닙니다.', 'A-33')).toHaveLength(2);
  });

  it('선택 강조 틀이 아닌 문장에서는 짚지 않는다', () => {
    expect(doubled('더는 선택지를 고르지 않을 수도 있을 것입니다.', 'A-33')).toEqual([]);
    expect(doubled('선택이 아닐 수도 있을 것입니다.', 'A-33')).toEqual([]);
  });
});
