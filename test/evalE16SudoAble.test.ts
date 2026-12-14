import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('통해 줄일 수도 있을 것입니다 같은 완곡 미래형도 E-16으로 짚음', () => {
  it('"자동화를 통해 업무 시간을 줄일 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('자동화를 통해 업무 시간을 줄일 수도 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('"챗봇을 통해 상담 대기 시간을 낮출 수도 있을 것입니다"와 "데이터를 통해 정확도를 높일 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('챗봇을 통해 상담 대기 시간을 낮출 수도 있을 것입니다.', 'E-16')).toHaveLength(1);
    expect(hits('데이터를 통해 정확도를 높일 수도 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('자동화를 통해 업무 시간을 줄일 수 있을 것입니다.', 'E-16')).toHaveLength(1);
    expect(hits('자동화를 통해 업무 시간을 줄일 수 있습니다.', 'E-16')).toHaveLength(1);
  });

  it('과거 사실 문장은 짚지 않는다', () => {
    expect(hits('자동화를 통해 업무 시간을 줄였습니다.', 'E-16')).toEqual([]);
  });
});
