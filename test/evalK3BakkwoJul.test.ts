import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('판도를 바꿔 줄 것입니다 같은 융합형도 K-3으로 짚음', () => {
  it('"이 결정이 판도를 바꿔 줄 것입니다"를 짚는다', () => {
    expect(hits('이 결정이 판도를 바꿔 줄 것입니다.', 'K-3')).toHaveLength(1);
  });

  it('"판을 바꿔 줄 겁니다"와 "판도를 바꿔 줄 수 있을 거예요"를 짚는다', () => {
    expect(hits('이 결정이 판을 바꿔 줄 겁니다.', 'K-3')).toHaveLength(1);
    expect(hits('이 기술이 판도를 바꿔 줄 수 있을 거예요.', 'K-3')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 기술은 판도를 바꿀 것입니다.', 'K-3')).toHaveLength(1);
    expect(hits('이 기술은 시장 판도를 바꾸는 중이다.', 'K-3')).toHaveLength(1);
  });

  it('판이 아닌 대상은 짚지 않는다', () => {
    expect(hits('그는 의견을 바꿔 줄 것입니다.', 'K-3')).toEqual([]);
    expect(hits('그는 일정을 바꿔 줄 것입니다.', 'K-3')).toEqual([]);
  });
});
