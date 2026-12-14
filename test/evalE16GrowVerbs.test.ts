import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('교육을 통해 역량을 키울 수 있을 것입니다 같은 미래형도 E-16으로 짚음', () => {
  it('"교육을 통해 역량을 키울 수 있을 것입니다"를 짚는다', () => {
    expect(hits('교육을 통해 역량을 키울 수 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('"기술을 통해 격차를 좁힐 수 있을 것입니다"와 "전환을 통해 범위를 넓힐 수 있을 것입니다"를 짚는다', () => {
    expect(hits('기술을 통해 격차를 좁힐 수 있을 것입니다.', 'E-16')).toHaveLength(1);
    expect(hits('전환을 통해 범위를 넓힐 수 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('"교육을 통해 역량을 키울 수 있을 겁니다"를 짚는다', () => {
    expect(hits('교육을 통해 역량을 키울 수 있을 겁니다.', 'E-16')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('자동화를 통해 업무 시간을 줄일 수도 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('통해 없이 키울 수 있을만 말하면 짚지 않는다', () => {
    expect(hits('역량을 키울 수 있을 것입니다.', 'E-16')).toEqual([]);
    expect(hits('교육을 통해 역량을 평가할 수 있을 것입니다.', 'E-16')).toEqual([]);
  });
});
