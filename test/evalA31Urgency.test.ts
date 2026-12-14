import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('시급한 시점·절실히 요구되는 시점도 A-31로 짚음', () => {
  it('"대응이 시급한 시점입니다"를 짚는다', () => {
    expect(hits('대응이 시급한 시점입니다.', 'A-31')).toHaveLength(1);
  });

  it('"준비가 시급한 시점이다"를 짚는다', () => {
    expect(hits('준비가 시급한 시점이다.', 'A-31')).toHaveLength(1);
  });

  it('"참여가 절실히 요구되는 시점입니다"를 짚는다', () => {
    expect(hits('참여가 절실히 요구되는 시점입니다.', 'A-31')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('관심이 필요한 시점입니다.', 'A-31')).toHaveLength(1);
    expect(hits('혁신이 절실한 시점입니다.', 'A-31')).toHaveLength(1);
  });

  it('구체 일정 문장은 짚지 않는다', () => {
    expect(hits('신청 마감이 임박한 시점이다.', 'A-31')).toEqual([]);
    expect(hits('회의가 시급한 안건부터 다룬다.', 'A-31')).toEqual([]);
  });
});
