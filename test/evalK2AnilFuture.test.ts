import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('과언이 아닐 것입니다 같은 미래형도 K-2로 짚음', () => {
  it('"이것은 과언이 아닐 것입니다"를 짚는다', () => {
    expect(hits('이것은 과언이 아닐 것입니다.', 'K-2')).toHaveLength(1);
  });

  it('"지나친 표현이 아닐 겁니다"와 "과언이 아닐 거예요"를 짚는다', () => {
    expect(hits('이것은 지나친 표현이 아닐 겁니다.', 'K-2')).toHaveLength(1);
    expect(hits('이것은 과언이 아닐 거예요.', 'K-2')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이것은 과언이 아닙니다.', 'K-2')).toHaveLength(1);
    expect(hits('강조해도 지나치지 않습니다.', 'K-2')).toHaveLength(1);
  });

  it('긍정 종결은 짚지 않는다', () => {
    expect(hits('이것은 과언이 될 것입니다.', 'K-2')).toEqual([]);
    expect(hits('이것은 과장이 아닐 것입니다.', 'K-2')).toEqual([]);
  });
});
