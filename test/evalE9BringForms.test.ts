import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '논문', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('변화를 가져올 것입니다 같은 미래형도 E-9로 짚음', () => {
  it('"변화를 가져올 것입니다"를 짚는다', () => {
    expect(hits('이 흐름은 큰 변화를 가져올 것입니다. 새 방식은 현장의 부담을 가져올 것입니다.', '일반', 'E-9')).toHaveLength(2);
  });

  it('"사회적 변화로 이어지게 될 것입니다"와 "성과를 가져올 겁니다"를 짚는다', () => {
    expect(hits('이 흐름은 사회적 변화로 이어지게 될 것입니다. 인력 확대는 비용 절감으로 이어지게 될 것입니다.', '일반', 'E-9')).toHaveLength(2);
    expect(hits('이 방식은 성과를 가져올 겁니다. 새 제도는 효과를 가져올 겁니다.', '일반', 'E-9')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('비용 증가로 이어질 수 있다. 인원 감소로 이어질 수 있다.', '일반', 'E-9')).toHaveLength(2);
    expect(hits('새 장비는 현장의 부담을 가져올 것으로 보입니다. 새 제도는 큰 변화를 가져올 것으로 보입니다.', '일반', 'E-9')).toHaveLength(2);
  });

  it('부정 문장과 논문에서는 짚지 않는다', () => {
    expect(hits('이 흐름은 변화를 가져오지 않을 것입니다. 새 방식도 부담을 가져오지 않을 것입니다.', '일반', 'E-9')).toEqual([]);
    expect(hits('이 흐름은 큰 변화를 가져올 것입니다. 새 방식은 현장의 부담을 가져올 것입니다.', '논문', 'E-9')).toEqual([]);
  });
});
