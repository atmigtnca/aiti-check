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

describe('마련해 나갈 수 있을 것입니다 같은 미래 가능형도 A-36으로 짚음', () => {
  it('"토대를 마련해 나갈 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('토대를 마련해 나갈 수 있을 것입니다.', 'A-36')).toHaveLength(2);
  });

  it('"기반을 마련해 갈 수 있을 거예요"와 "제도를 마련해 나갈 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('기반을 마련해 갈 수 있을 거예요.', 'A-36')).toHaveLength(2);
    expect(doubled('제도를 마련해 나갈 수 있을 겁니다.', 'A-36')).toHaveLength(2);
  });

  it('"지원 대상을 확충해 나갈 수 있을 것입니다"와 "절차를 개선해 나갈 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('지원 대상을 확충해 나갈 수 있을 것입니다.', 'A-36')).toHaveLength(2);
    expect(doubled('절차를 개선해 나갈 수 있을 겁니다.', 'A-36')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('토대를 마련해 나갈 것입니다.', 'A-36')).toHaveLength(2);
    expect(doubled('지원 대상을 확충해 나갈 계획입니다.', 'A-36')).toHaveLength(2);
  });

  it('과거 사실 문장은 짚지 않는다', () => {
    expect(doubled('토대를 마련해 나갈 수 있었습니다.', 'A-36')).toEqual([]);
    expect(doubled('절차를 개선해 나갔습니다.', 'A-36')).toEqual([]);
  });
});
