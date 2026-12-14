import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('쾌거를 이루게 되었다 같은 호평 변형도 A-40으로 짚음', () => {
  it('"선수단은 대회에서 쾌거를 이루게 되었다"를 짚는다', () => {
    expect(hits('선수단은 대회에서 쾌거를 이루게 되었다.', 'A-40')).toEqual([
      '쾌거를 이루게 되었다',
    ]);
  });

  it('"선수단은 대회에서 쾌거를 이루게 되었습니다"를 짚는다', () => {
    expect(hits('선수단은 대회에서 쾌거를 이루게 되었습니다.', 'A-40')).toEqual([
      '쾌거를 이루게 되었습니다',
    ]);
  });

  it('"올해는 역대 최고의 성과를 거두었다"를 짚는다', () => {
    expect(hits('올해는 역대 최고의 성과를 거두었다.', 'A-40')).toEqual([
      '역대 최고의 성과를 거두었다',
    ]);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('팀이 쾌거를 이루었다.', 'A-40')).toEqual(['쾌거를 이루었다']);
    expect(hits('팀은 역대 최고의 실적을 거두었다.', 'A-40')).toEqual(['역대 최고의 실적']);
  });

  it('수치를 적은 사실 문장과 평범한 성과 문장은 짚지 않는다', () => {
    expect(hits('팀이 역대 최고의 매출을 기록했다.', 'A-40')).toEqual([]);
    expect(hits('그는 오랜 노력 끝에 성과를 거두었다.', 'A-40')).toEqual([]);
  });
});
