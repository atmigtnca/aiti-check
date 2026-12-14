import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('핵심이 될 것입니다 같은 미래형도 E-12로 짚음', () => {
  it('"기록은 핵심이 될 것입니다"를 짚는다', () => {
    expect(hits('기록은 핵심이 될 것입니다.', 'E-12')).toHaveLength(1);
  });

  it('"핵심이 될 것이다"·"될 겁니다"·"될 거예요"와 "기본이 될 것입니다"·"바탕이 될 것입니다"·"출발점이 될 것입니다"를 짚는다', () => {
    expect(hits('기록은 핵심이 될 것이다.', 'E-12')).toHaveLength(1);
    expect(hits('기록은 핵심이 될 겁니다.', 'E-12')).toHaveLength(1);
    expect(hits('기록은 핵심이 될 거예요.', 'E-12')).toHaveLength(1);
    expect(hits('조건은 기본이 될 것입니다.', 'E-12')).toHaveLength(1);
    expect(hits('신뢰는 바탕이 될 것입니다.', 'E-12')).toHaveLength(1);
    expect(hits('이 계획은 출발점이 될 것입니다.', 'E-12')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('기록은 핵심이 되었다.', 'E-12')).toHaveLength(1);
    expect(hits('조건은 핵심이 되어 있습니다.', 'E-12')).toHaveLength(1);
    expect(hits('수면은 건강 관리의 기본입니다.', 'E-12')).toHaveLength(1);
  });

  it('될 수 있다 문장과 정의 틀은 짚지 않는다', () => {
    expect(hits('기록은 핵심이 될 수 있다.', 'E-12')).toEqual([]);
    expect(hits('회의가 다음 주에 열리게 될 것입니다.', 'E-12')).toEqual([]);
  });
});
