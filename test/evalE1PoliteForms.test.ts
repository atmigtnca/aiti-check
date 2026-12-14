import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('효과가 있어요 같은 해요체 융합형도 E-1로 짚음', () => {
  it('"이 방법에는 효과가 있어요"를 짚는다', () => {
    expect(hits('이 방법에는 효과가 있어요.', 'E-1')).toEqual(['효과가 있어요']);
  });

  it('"이 방법에는 효과가 있네요"를 짚는다', () => {
    expect(hits('이 방법에는 효과가 있네요.', 'E-1')).toEqual(['효과가 있네요']);
  });

  it('"이 앱은 효과를 줘요"를 짚는다', () => {
    expect(hits('이 앱은 효과를 줘요.', 'E-1')).toEqual(['효과를 줘요']);
  });

  it('"이 앱은 효과를 줍니다"를 짚는다', () => {
    expect(hits('이 앱은 효과를 줍니다.', 'E-1')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 앱은 도움이 돼요.', 'E-1')).toEqual(['도움이 돼요']);
    expect(hits('이 앱은 효과를 줄 것이다.', 'E-1')).toHaveLength(1);
    expect(hits('이 방법은 학생들의 학습에 영향을 줘요.', 'E-1')).toHaveLength(1);
  });

  it('효과가 아닌 문장과 관형절은 짚지 않는다', () => {
    expect(hits('이 단어에는 이런 의미가 있어요.', 'E-1')).toEqual([]);
    expect(hits('도움을 줘서 고마웠어요.', 'E-1')).toEqual([]);
    expect(hits('효과가 있는 약을 찾았다.', 'E-1')).toEqual([]);
  });
});
