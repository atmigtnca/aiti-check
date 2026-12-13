import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' | '보고서' | '논문' = '일반') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('"절차를 점검할 계획이다" 계획 예고', () => {
  it('점검할 계획이다로 일을 미루는 문장을 A-36으로 짚는다', () => {
    expect(idsOf('관계 기관과 지원 절차를 점검할 계획이다.', '보고서')).toContain('A-36');
    expect(idsOf('유통 관행을 지속적으로 점검할 계획이다.', '보고서')).toContain('A-36');
  });

  it('보완·정비·강화할 계획이다로 미루는 문장도 A-36으로 짚는다', () => {
    expect(idsOf('표준특허 관련 정보 제공과 전문 상담을 보완할 계획이다.', '보고서')).toContain('A-36');
    expect(idsOf('한곳에서 확인할 수 있도록 사업 안내를 정비할 계획이다.', '보고서')).toContain('A-36');
    expect(idsOf('협력 사업을 촉진하기 위한 지원 체계를 강화할 계획이다.', '보고서')).toContain('A-36');
  });

  it('이미 점검·보완한 일과 확대·추진할 계획은 A-36으로 짚지 않는다', () => {
    expect(idsOf('지원 절차를 점검하였다.', '보고서')).not.toContain('A-36');
    expect(idsOf('전문 상담을 보완하고 결과를 발표했다.', '보고서')).not.toContain('A-36');
    expect(idsOf('사업 규모를 확대할 계획이다.', '보고서')).not.toContain('A-36');
    expect(idsOf('새 사업을 추진할 계획이다.', '보고서')).not.toContain('A-36');
  });
});
