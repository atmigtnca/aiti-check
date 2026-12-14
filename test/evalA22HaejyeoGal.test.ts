import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('명확해져 갈 것입니다 같은 미래형도 A-22로 짚음', () => {
  it('"이 기준은 명확해져 갈 것입니다"를 짚는다', () => {
    expect(hits('이 기준은 명확해져 갈 것입니다.', 'A-22')).toHaveLength(1);
  });

  it('"이 목표는 분명해져 가고 있습니다"와 "이 기준은 명확해져 갈 겁니다"를 짚는다', () => {
    expect(hits('이 목표는 분명해져 가고 있습니다.', 'A-22')).toHaveLength(1);
    expect(hits('이 기준은 명확해져 갈 겁니다.', 'A-22')).toHaveLength(1);
  });

  it('"이 목표는 명확해져 갈 거예요"를 짚는다', () => {
    expect(hits('이 목표는 명확해져 갈 거예요.', 'A-22')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 기준은 명확해져 있습니다.', 'A-22')).toHaveLength(1);
    expect(hits('이 목표는 분명해질 것입니다.', 'A-22')).toHaveLength(1);
  });

  it('명확·분명이 아닌 형용사는 짚지 않는다', () => {
    expect(hits('이 기준은 확실해져 갈 것입니다.', 'A-22')).toEqual([]);
    expect(hits('이 목표는 분명해 가고 있습니다.', 'A-22')).toEqual([]);
  });
});
