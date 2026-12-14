import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('밑거름이 되어 주고 있을 것입니다 같은 미래형도 A-35로 짚음', () => {
  it('"이 사업은 후속 사업의 밑거름이 되어 주고 있을 것입니다"를 짚는다', () => {
    expect(hits('이 사업은 후속 사업의 밑거름이 되어 주고 있을 것입니다.', 'A-35')).toHaveLength(1);
  });

  it('"초석이 돼 주고 있을 겁니다"와 "발판이 되어 주고 있을 거예요"를 짚는다', () => {
    expect(hits('이 자료는 초석이 돼 주고 있을 겁니다.', 'A-35')).toHaveLength(1);
    expect(hits('이 경험은 발판이 되어 주고 있을 거예요.', 'A-35')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 사업은 후속 사업의 밑거름이 되어 주고 있습니다.', 'A-35')).toHaveLength(1);
    expect(hits('이 자료는 토대가 되어 줄 것입니다.', 'A-35')).toHaveLength(1);
  });

  it('부정 문장과 사실 문장은 짚지 않는다', () => {
    expect(hits('이 사업은 밑거름이 되어 주지 않고 있을 것입니다.', 'A-35')).toEqual([]);
    expect(hits('자료를 취합해 토대를 마련해 주고 있을 것입니다.', 'A-35')).toEqual([]);
  });
});
