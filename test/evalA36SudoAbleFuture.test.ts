import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('토대를 마련해 나갈 수도 있을 것입니다 같은 완곡형도 A-36으로 짚음', () => {
  it('"토대를 마련해 나갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('토대를 마련해 나갈 수도 있을 것입니다.', 'A-36')).toHaveLength(2);
  });

  it('"바탕을 마련해 갈 수도 있을 겁니다"와 "토대를 마련해 나아갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('바탕을 마련해 갈 수도 있을 겁니다.', 'A-36')).toHaveLength(2);
    expect(doubled('토대를 마련해 나아갈 수도 있을 것입니다.', 'A-36')).toHaveLength(2);
  });

  it('"지원 대상을 확충해 나갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('지원 대상을 확충해 나갈 수도 있을 것입니다.', 'A-36')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('토대를 마련해 나갈 수 있을 것입니다.', 'A-36')).toHaveLength(2);
    expect(doubled('토대를 마련해 나가겠습니다.', 'A-36')).toHaveLength(2);
  });

  it('구호 틀이 아닌 문장에서는 짚지 않는다', () => {
    expect(doubled('토대를 마련해 둔 자료를 살펴보았습니다.', 'A-36')).toEqual([]);
    expect(doubled('지원 대상을 확충해 나갈 방법을 논의했습니다.', 'A-36')).toEqual([]);
  });
});
