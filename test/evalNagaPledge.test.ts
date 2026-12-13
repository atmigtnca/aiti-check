import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' | '보고서' = '일반') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('"만들어 나가겠습니다" 다짐과 추상 질서 확립 약속', () => {
  it('"만들어 나가겠습니다" 다짐을 A-36으로 짚는다', () => {
    expect(idsOf('누구나 안심하고 살아갈 수 있는 안전한 대한민국을 만들어 나가겠습니다.', '메일')).toContain('A-36');
    expect(idsOf('함께 더 나은 미래를 만들어 나가겠습니다.', '메일')).toContain('A-36');
    expect(idsOf('열린 공간을 시민과 함께 만들어 나가겠다고 밝혔다.', '보고서')).toContain('A-36');
  });

  it('추상 대상을 확립·구축해 나가겠다는 약속을 A-36으로 짚는다', () => {
    expect(idsOf('공정한 거래 질서를 확립해 나가겠다고 강조했다.', '보고서')).toContain('A-36');
    expect(idsOf('시민과의 신뢰를 구축해 나가겠습니다.', '메일')).toContain('A-36');
    expect(idsOf('공정한 문화를 조성해 나가겠습니다.', '메일')).toContain('A-36');
  });

  it('이미 만든 구체적인 공간과 지난 절차는 A-36으로 짚지 않는다', () => {
    expect(idsOf('주민과 함께 만들어 온 열린 공간을 공개했다.', '보고서')).not.toContain('A-36');
    expect(idsOf('신뢰를 얻기 위해 설명 절차를 확립했다.', '보고서')).not.toContain('A-36');
  });

  it('구체적인 기반 시설 계획과 일반적인 지원 약속은 A-36으로 짚지 않는다', () => {
    expect(idsOf('다음 달부터 도로망을 구축해 나가겠습니다.', '보고서')).not.toContain('A-36');
    expect(idsOf('중소기업을 지원해 나가겠습니다.', '메일')).not.toContain('A-36');
  });
});
