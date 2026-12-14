import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('채널로 부상해 나갈 것입니다 같은 미래형도 A-27로 짚음', () => {
  it('"이 제품은 채널로 부상해 나갈 것입니다"를 짚는다', () => {
    expect(hits('이 제품은 채널로 부상해 나갈 것입니다.', 'A-27')).toHaveLength(1);
  });

  it('"이 키워드는 주류로 부상해 갈 것입니다"와 "이 플랫폼은 새로운 강자로 부상해 나가고 있습니다"를 짚는다', () => {
    expect(hits('이 키워드는 주류로 부상해 갈 것입니다.', 'A-27')).toHaveLength(1);
    expect(hits('이 플랫폼은 새로운 강자로 부상해 나가고 있습니다.', 'A-27')).toHaveLength(1);
  });

  it('"이 제품은 채널로 부상해 나갈 겁니다"를 짚는다', () => {
    expect(hits('이 제품은 채널로 부상해 나갈 겁니다.', 'A-27')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 제품은 채널로 부상했습니다.', 'A-27')).toHaveLength(1);
    expect(hits('이 플랫폼은 새로운 강자로 부상하고 있습니다.', 'A-27')).toHaveLength(1);
  });

  it('부상이 아닌 동사와 목록 밖 주어는 짚지 않는다', () => {
    expect(hits('이 제품은 채널로 소개해 나갈 것입니다.', 'A-27')).toEqual([]);
    expect(hits('이 제품은 시장으로 부상해 나갈 것입니다.', 'A-27')).toEqual([]);
  });
});
