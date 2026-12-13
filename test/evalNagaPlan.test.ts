import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' | '보고서' | '논문' = '일반') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('"지속해 나갈 계획이다" 해 나갈 계획 예고', () => {
  it('지속해 나갈 계획으로 미루는 문장을 A-36으로 짚는다', () => {
    expect(idsOf('기업의 부담이 줄도록 범정부 차원의 지원을 지속해 나갈 계획이다.', '보고서')).toContain('A-36');
    expect(idsOf('청소년의 실무 역량을 지원해 나갈 계획이다.', '보고서')).not.toContain('A-36');
    expect(idsOf('종합 지원 체계를 단계적으로 구축해 나갈 계획이다.', '보고서')).not.toContain('A-36');
  });

  it('실천해 나가기를 바란다는 바람을 A-36으로 짚는다', () => {
    expect(idsOf('국민 모두가 나라 사랑을 실천해 나가기를 바란다고 밝혔다.', '보고서')).toContain('A-36');
  });

  it('지원·구축·확대·권장해 나갈 계획과 이미 한 일은 A-36으로 짚지 않는다', () => {
    expect(idsOf('바이오헬스 분야 투자를 꾸준히 확대해 나갈 계획이다.', '일반')).not.toContain('A-36');
    expect(idsOf('새 기준을 현장에 적극 권장해 나갈 계획이다.', '보고서')).not.toContain('A-36');
    expect(idsOf('지난 사업을 지속해 왔고 올해 마쳤다.', '보고서')).not.toContain('A-36');
  });
});
