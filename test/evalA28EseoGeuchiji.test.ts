import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('홍보에서 그치지 않겠습니다 같은 에서 끼임형도 A-28로 짚음', () => {
  it('"홍보에서 그치지 않겠습니다"를 짚는다', () => {
    expect(doubled('홍보에서 그치지 않겠습니다.', 'A-28')).toHaveLength(2);
  });

  it('"교육에서 그치지 않을 것입니다"를 짚는다', () => {
    expect(doubled('교육에서 그치지 않을 것입니다.', 'A-28')).toHaveLength(2);
  });

  it('"훈련에서 그치지 않고 있습니다"를 짚는다', () => {
    expect(doubled('훈련에서 그치지 않고 있습니다.', 'A-28')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('교육에만 그치지 않겠습니다.', 'A-28')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('홍보에서 그치지 않고 자료를 배포했습니다.', 'A-28')).toEqual([]);
  });
});
