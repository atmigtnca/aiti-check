import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('마련되어야 할 필요가 있다 같은 당위 틀도 E-3으로 짚음', () => {
  it('"기준이 마련되어야 할 필요가 있다"를 짚는다', () => {
    expect(hits('기준이 마련되어야 할 필요가 있다. 문제가 해결되어야 할 필요가 있다. 준비가 되어야 할 필요가 있다.', 'E-3')).toHaveLength(3);
  });

  it('"제출돼야 할 필요가 있다"와 "필요가 있습니다"를 짚는다', () => {
    expect(hits('서류가 제출돼야 할 필요가 있다. 일정이 조정돼야 할 필요가 있습니다. 절차가 보완돼야 할 필요가 있다.', 'E-3')).toHaveLength(3);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('정부의 지원이 필요하다. 정부의 지원이 필요하다. 정부의 지원이 필요하다.', 'E-3')).toHaveLength(3);
  });

  it('이미 일어난 사실 문장은 짚지 않는다', () => {
    expect(hits('기준이 이미 마련되었다.', 'E-3')).toEqual([]);
    expect(hits('서류를 어제 제출했다.', 'E-3')).toEqual([]);
  });
});
