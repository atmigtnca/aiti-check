import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('교육에 그치지 아니할 것입니다 같은 문어체도 A-28로 짚음', () => {
  it('"교육에 그치지 아니할 것입니다"를 짚는다', () => {
    expect(doubled('교육에 그치지 아니할 것입니다.', 'A-28')).toHaveLength(2);
  });

  it('"교육에 그치지 아니할 겁니다"를 짚는다', () => {
    expect(doubled('교육에 그치지 아니할 겁니다.', 'A-28')).toHaveLength(2);
  });

  it('"홍보에만 그치지 아니하고 있습니다"를 짚는다', () => {
    expect(doubled('홍보에만 그치지 아니하고 있습니다.', 'A-28')).toHaveLength(2);
  });

  it('"교육에 그치지 아니하겠습니다"를 짚는다', () => {
    expect(doubled('교육에 그치지 아니하겠습니다.', 'A-28')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('교육에만 그치지 않겠습니다.', 'A-28')).toHaveLength(2);
    expect(doubled('홍보에서 그치지 않을 것입니다.', 'A-28')).toHaveLength(2);
  });

  it('사실 행동 문장은 짚지 않는다', () => {
    expect(doubled('그는 말에 그치지 않고 실제로 행동했습니다.', 'A-28')).toEqual([]);
  });
});
