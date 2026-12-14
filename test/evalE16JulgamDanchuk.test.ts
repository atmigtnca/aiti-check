import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('비용을 절감할 수 있을 것입니다 같은 통해 가능형도 E-16으로 짚음', () => {
  it('"자동화를 통해 비용을 절감할 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('자동화를 통해 비용을 절감할 수 있을 것입니다.', 'E-16')).toHaveLength(2);
  });

  it('"자동화를 통해 처리 시간을 단축할 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('자동화를 통해 처리 시간을 단축할 수 있을 것입니다.', 'E-16')).toHaveLength(2);
  });

  it('"자동화를 통해 비용을 절감할 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('자동화를 통해 비용을 절감할 수 있을 겁니다.', 'E-16')).toHaveLength(2);
  });

  it('"자동화를 통해 처리 시간을 단축할 수 있을 거예요"를 짚는다', () => {
    expect(doubled('자동화를 통해 처리 시간을 단축할 수 있을 거예요.', 'E-16')).toHaveLength(2);
  });

  it('"자동화를 통해 비용을 절감할 수 있습니다"를 짚는다', () => {
    expect(doubled('자동화를 통해 비용을 절감할 수 있습니다.', 'E-16')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('자동화를 통해 업무 시간을 줄일 수 있을 것입니다.', 'E-16')).toHaveLength(2);
  });

  it('수 있을 없는 미래 예고는 짚지 않는다', () => {
    expect(doubled('자동화를 통해 비용을 절감할 것입니다.', 'E-16')).toEqual([]);
  });

  it('확대할 수 있을 것입니다는 짚지 않는다', () => {
    expect(doubled('자동화를 통해 처리 범위를 확대할 수 있을 것입니다.', 'E-16')).toEqual([]);
  });

  it('통해 없는 문장은 짚지 않는다', () => {
    expect(doubled('비용을 절감할 수 있을 것입니다.', 'E-16')).toEqual([]);
  });
});
