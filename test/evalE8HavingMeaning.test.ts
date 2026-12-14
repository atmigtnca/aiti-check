import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('중요한 의미를 가지고 있다도 E-8로 짚음', () => {
  it('"이번 협약은 지역 경제에 중요한 의미를 가지고 있다"를 짚는다', () => {
    expect(hits('이번 협약은 지역 경제에 중요한 의미를 가지고 있다.', 'E-8')).toHaveLength(1);
  });

  it('"의미를 가지고 있습니다"와 "의미를 가진다"를 짚는다', () => {
    expect(hits('이 기록은 후속 연구에 의미를 가지고 있습니다.', 'E-8')).toHaveLength(1);
    expect(hits('그 한마디는 회의 분위기에 의미를 가진다.', 'E-8')).toHaveLength(1);
    expect(hits('그 한마디가 회의 분위기에 의미를 가진다고 여겨진다.', 'E-8')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('속도를 높인 점에서 의미가 있다.', 'E-8')).toHaveLength(1);
    expect(hits('이 결과는 정책 설계에 의미가 있을 것이다.', 'E-8')).toHaveLength(1);
  });

  it('사전 정의 문장과 관형절은 짚지 않는다', () => {
    expect(hits('이 단어에는 큰 의미가 있다.', 'E-8')).toEqual([]);
    expect(hits('의미를 가진 단어를 찾았다.', 'E-8')).toEqual([]);
  });
});
