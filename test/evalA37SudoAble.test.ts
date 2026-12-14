import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('한 걸음 더 나아갈 수도 있을 것입니다 같은 완곡형도 A-37로 짚음', () => {
  it('"한 걸음 더 나아갈 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('한 걸음 더 나아갈 수도 있을 것입니다.', 'A-37')).toHaveLength(1);
  });

  it('"한 단계 더 도약할 수도 있을 것입니다"와 "한 걸음 더 나아갈 수도 있을 거예요"를 짚는다', () => {
    expect(hits('한 단계 더 도약할 수도 있을 것입니다.', 'A-37')).toHaveLength(1);
    expect(hits('한 걸음 더 나아갈 수도 있을 거예요.', 'A-37')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('한 걸음 더 나아갈 수 있을 것입니다.', 'A-37')).toHaveLength(1);
    expect(hits('한 단계 더 도약할 수 있습니다.', 'A-37')).toHaveLength(1);
  });

  it('틀 없는 사실 문장은 짚지 않는다', () => {
    expect(hits('그는 앞으로 나아갈 수도 있을 것이다.', 'A-37')).toEqual([]);
    expect(hits('학생들은 앞으로 나아갈 수도 있을 것입니다.', 'A-37')).toEqual([]);
  });
});
