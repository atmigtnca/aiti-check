import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('발판이 되어줍니다 같은 예고도 A-35로 짚음', () => {
  it('"발판이 되어줍니다"를 짚는다', () => {
    expect(hits('이 경험이 발판이 되어줍니다.', 'A-35')).toHaveLength(1);
  });

  it('"토대가 돼줍니다"를 짚는다', () => {
    expect(hits('이 결정은 중요한 토대가 돼줍니다.', 'A-35')).toHaveLength(1);
  });

  it('"발판이 돼 줄 거예요"를 짚는다', () => {
    expect(hits('이 활동은 발판이 돼 줄 거예요.', 'A-35')).toHaveLength(1);
  });

  it('"발판이 되어 줄 수 있습니다"를 짚는다', () => {
    expect(hits('이 활동은 발판이 되어 줄 수 있습니다.', 'A-35')).toHaveLength(1);
  });

  it('"밑거름이 돼 줄 것입니다"를 짚는다', () => {
    expect(hits('이 노력은 밑거름이 돼 줄 것입니다.', 'A-35')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 경험은 초석이 될 것입니다.', 'A-35')).toHaveLength(1);
    expect(hits('이 경험은 발판이 되어 줄 것입니다.', 'A-35')).toHaveLength(1);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(hits('이 경험이 발판이 되어주었다.', 'A-35')).toEqual([]);
    expect(hits('그는 초석을 다지는 작업을 했다.', 'A-35')).toEqual([]);
  });
});
