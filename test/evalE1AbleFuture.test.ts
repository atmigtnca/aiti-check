import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('도움이 될 수 있을 것입니다 같은 미래 가능형도 E-1로 짚음', () => {
  it('"이 프로그램은 업무에 도움이 될 수 있을 것입니다"를 짚는다', () => {
    expect(hits('이 프로그램은 업무에 도움이 될 수 있을 것입니다.', '일반', 'E-1')).toHaveLength(1);
  });

  it('"이 앱은 사용자에게 효과를 줄 수 있을 것입니다"와 "이 방법에는 효과가 있을 수 있을 것입니다"를 짚는다', () => {
    expect(hits('이 앱은 사용자에게 효과를 줄 수 있을 것입니다.', '일반', 'E-1')).toHaveLength(1);
    expect(hits('이 방법에는 효과가 있을 수 있을 것입니다.', '일반', 'E-1')).toHaveLength(1);
  });

  it('"이 프로그램은 업무에 도움이 돼 줄 수 있을 것입니다"와 "도움이 될 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 프로그램은 업무에 도움이 돼 줄 수 있을 것입니다.', '일반', 'E-1')).toHaveLength(1);
    expect(hits('이 프로그램은 업무에 도움이 될 수도 있을 것입니다.', '일반', 'E-1')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 프로그램은 업무에 도움이 됩니다.', '일반', 'E-1')).toHaveLength(1);
    expect(hits('이 앱은 효과를 줍니다.', '일반', 'E-1')).toHaveLength(1);
    expect(hits('이 프로그램은 도움이 돼 줄 것입니다.', '일반', 'E-1')).toHaveLength(1);
  });

  it('될 수 있다 현재형은 짚지 않는다', () => {
    expect(hits('이 프로그램은 업무에 도움이 될 수 있다.', '일반', 'E-1')).toEqual([]);
    expect(hits('이 앱은 사용자에게 효과를 줄 수 있다.', '일반', 'E-1')).toEqual([]);
  });
});
