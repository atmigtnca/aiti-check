import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('시사하는 바가 클 수 있을 것입니다 같은 미래형도 E-8로 짚음', () => {
  it('"시사하는 바가 클 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('시사하는 바가 클 수 있을 것입니다.', 'E-8')).toHaveLength(2);
  });

  it('"시사하는 바가 클 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('시사하는 바가 클 수 있을 겁니다.', 'E-8')).toHaveLength(2);
  });

  it('"의미를 지닐 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('의미를 지닐 수 있을 것입니다.', 'E-8')).toHaveLength(2);
  });

  it('"의미를 지닐 수 있습니다"를 짚는다', () => {
    expect(doubled('의미를 지닐 수 있습니다.', 'E-8')).toHaveLength(2);
  });

  it('"의미가 있을 수 있습니다"를 짚는다', () => {
    expect(doubled('의미가 있을 수 있습니다.', 'E-8')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('시사하는 바가 클 것입니다.', 'E-8')).toHaveLength(2);
    expect(doubled('의미가 있을 것입니다.', 'E-8')).toHaveLength(2);
  });

  it('평서 수 있다 문장은 짚지 않는다', () => {
    expect(doubled('시사하는 바가 클 수 있다.', 'E-8')).toEqual([]);
    expect(doubled('의미를 지닐 수 있다.', 'E-8')).toEqual([]);
  });
});
