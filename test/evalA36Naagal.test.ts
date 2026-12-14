import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('마련해 나아갈 계획입니다 같은 종결도 A-36으로 짚음', () => {
  it('"우리 회사는 토대를 마련해 나아갈 계획입니다"를 짚는다', () => {
    expect(doubled('우리 회사는 토대를 마련해 나아갈 계획입니다.', 'A-36')).toHaveLength(2);
  });

  it('"우리 회사는 바탕을 마련해 나아갈 것입니다"를 짚는다', () => {
    expect(doubled('우리 회사는 바탕을 마련해 나아갈 것입니다.', 'A-36')).toHaveLength(2);
  });

  it('"우리 회사는 기반을 마련해 나아갈 거예요"를 짚는다', () => {
    expect(doubled('우리 회사는 기반을 마련해 나아갈 거예요.', 'A-36')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('우리 회사는 토대를 마련해 나갈 것입니다.', 'A-36')).toHaveLength(2);
    expect(doubled('우리 회사는 토대를 마련해 갈 계획입니다.', 'A-36')).toHaveLength(2);
  });

  it('과거형 사실 문장은 짚지 않는다', () => {
    expect(doubled('우리 회사는 토대를 마련해 나아간 적이 있습니다.', 'A-36')).toEqual([]);
    expect(doubled('우리 회사는 토대를 마련했습니다.', 'A-36')).toEqual([]);
  });
});
