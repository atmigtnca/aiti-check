import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('토대가 되어 갈 수도 있을 것입니다 같은 완곡형도 A-35로 짚음', () => {
  it('"토대가 되어 갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('토대가 되어 갈 수도 있을 것입니다.', 'A-35')).toHaveLength(2);
  });

  it('"초석이 되어 갈 수도 있을 겁니다"와 "밑거름이 돼 갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('초석이 되어 갈 수도 있을 겁니다.', 'A-35')).toHaveLength(2);
    expect(doubled('밑거름이 돼 갈 수도 있을 것입니다.', 'A-35')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('토대가 되어 갈 수 있을 것입니다.', 'A-35')).toHaveLength(2);
    expect(doubled('토대가 되어 갈 것입니다.', 'A-35')).toHaveLength(2);
  });

  it('과거 사실 문장에서는 짚지 않는다', () => {
    expect(doubled('이 사업은 토대가 되었습니다.', 'A-35')).toEqual([]);
    expect(doubled('이 사업은 토대가 되어 있었습니다.', 'A-35')).toEqual([]);
  });
});
