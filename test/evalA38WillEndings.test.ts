import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('핵심은 결국 실행이 될 겁니다 같은 종결도 A-38로 짚음', () => {
  it('"핵심은 결국 실행이 될 겁니다"를 짚는다', () => {
    expect(hits('핵심은 결국 실행이 될 겁니다.', 'A-38')).toHaveLength(1);
  });

  it('"요점은 결국 경험이 될 거예요"와 "결국 관건은 속도가 될 겁니다"를 짚는다', () => {
    expect(hits('요점은 결국 경험이 될 거예요.', 'A-38')).toHaveLength(1);
    expect(hits('결국 관건은 속도가 될 겁니다.', 'A-38')).toHaveLength(1);
  });

  it('"핵심은 결국 현장에 있을 겁니다"를 짚는다', () => {
    expect(hits('핵심은 결국 현장에 있을 겁니다.', 'A-38')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('결국 핵심은 실행입니다.', 'A-38')).toHaveLength(1);
    expect(hits('핵심은 결국 실행이 될 것입니다.', 'A-38')).toHaveLength(1);
  });

  it('결국 틀 없는 문장은 짚지 않는다', () => {
    expect(hits('요점은 회의가 길다는 점입니다.', 'A-38')).toEqual([]);
  });
});
