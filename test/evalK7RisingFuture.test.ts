import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('중요도가 높아질 것입니다 같은 미래 부상 종결도 K-7로 짚음', () => {
  it('"중요도가 높아질 것입니다"를 짚는다', () => {
    expect(hits('중요도가 높아질 것입니다.', 'K-7')).toHaveLength(1);
  });

  it('"필요성이 높아질 것이다"를 짚는다', () => {
    expect(hits('필요성이 높아질 것이다.', 'K-7')).toHaveLength(1);
  });

  it('"중요성이 높아질 겁니다"·"필요도가 높아질 거예요"를 짚는다', () => {
    expect(hits('중요성이 높아질 겁니다.', 'K-7')).toHaveLength(1);
    expect(hits('필요도가 높아질 거예요.', 'K-7')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('중요도가 높아지고 있습니다.', 'K-7')).toHaveLength(1);
    expect(hits('중요성이 대두되고 있다.', 'K-7')).toHaveLength(1);
  });

  it('과거 사실과 완곡한 가능형은 짚지 않는다', () => {
    expect(hits('회의에서는 중요도가 높아졌다.', 'K-7')).toEqual([]);
    expect(hits('중요도가 높아질 수 있다.', 'K-7')).toEqual([]);
  });
});
