import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('중요도가 높아지고 있습니다 상투적 부상', () => {
  it('중요도가 높아지고 있습니다를 K-7로 짚는다', () => {
    expect(ruleIds('중요도가 높아지고 있습니다.')).toContain('K-7');
  });

  it('중요도가 커지고 있습니다와 중요도가 대두되고 있습니다도 K-7로 짚는다', () => {
    expect(ruleIds('중요도가 커지고 있습니다.')).toContain('K-7');
    expect(ruleIds('중요도가 대두되고 있습니다.')).toContain('K-7');
    expect(ruleIds('중요도는 높아지고 있다.')).toContain('K-7');
  });

  it('필요도가 커지고 있습니다도 K-7로 짚는다', () => {
    expect(ruleIds('필요도가 커지고 있습니다.')).toContain('K-7');
  });

  it('중요도가 높은 자료와 중요도를 높였다는 K-7로 걸지 않는다', () => {
    expect(ruleIds('중요도가 높은 자료를 모았다.')).not.toContain('K-7');
    expect(ruleIds('그는 중요도를 높여 말했다.')).not.toContain('K-7');
  });

  it('중요성이 대두되고 있습니다와 필요성이 높아지고 있습니다는 종전대로 K-7로 짚는다', () => {
    expect(ruleIds('중요성이 대두되고 있습니다.')).toContain('K-7');
    expect(ruleIds('필요성이 높아지고 있습니다.')).toContain('K-7');
  });
});
