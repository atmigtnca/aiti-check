import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function doubled(text: string, ruleId: string): string[] {
  return hits(`${text} ${text}`, ruleId);
}

describe('밑거름이 돼 줄 수 있을 겁니다 같은 미래형도 A-35로 짚음', () => {
  it('"밑거름이 돼 줄 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('이 사업은 지역의 밑거름이 돼 줄 수 있을 겁니다.', 'A-35')).toHaveLength(2);
  });

  it('"초석이 되어 줄 수 있을 거예요"와 "발판이 될 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('이 계획은 초석이 되어 줄 수 있을 거예요.', 'A-35')).toHaveLength(2);
    expect(doubled('이 투자는 발판이 될 수 있을 것입니다.', 'A-35')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이 사업은 지역의 밑거름이 돼 줄 수 있습니다.', 'A-35')).toHaveLength(2);
    expect(doubled('이 투자는 발판이 될 수 있습니다.', 'A-35')).toHaveLength(2);
  });

  it('과거 사실과 은유 없는 문장은 짚지 않는다', () => {
    expect(doubled('이 계획은 지역의 밑거름이 돼 줄 수 있었습니다.', 'A-35')).toEqual([]);
    expect(doubled('이 자료를 봐 줄 수 있을 겁니다.', 'A-35')).toEqual([]);
  });
});
