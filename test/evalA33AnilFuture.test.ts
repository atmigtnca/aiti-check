import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('이제는 선택이 아닐 것입니다 같은 미래형도 A-33으로 짚음', () => {
  it('"이제는 선택이 아닐 것입니다"를 짚는다', () => {
    expect(doubled('이제는 선택이 아닐 것입니다.', 'A-33')).toHaveLength(2);
  });

  it('"더 이상 선택지가 아닐 겁니다"를 짚는다', () => {
    expect(doubled('더 이상 선택지가 아닐 겁니다.', 'A-33')).toHaveLength(2);
  });

  it('"이제는 선택사항이 아닐 거예요"를 짚는다', () => {
    expect(doubled('이제는 선택사항이 아닐 거예요.', 'A-33')).toHaveLength(2);
  });

  it('"더는 선택이 아닐 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('더는 선택이 아닐 수 있을 것입니다.', 'A-33')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('더 이상 선택이 아닙니다.', 'A-33')).toHaveLength(2);
    expect(doubled('더는 선택지가 아닙니다.', 'A-33')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('그것은 선택이 아니었습니다.', 'A-33')).toEqual([]);
    expect(doubled('더 이상 선택이 아닌 필수 준비를 갖추었습니다.', 'A-33')).toEqual([]);
  });
});
