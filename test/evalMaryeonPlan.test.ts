import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' | '보고서' | '논문' = '일반') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('"방안을 마련하고자 한다" 마련 예고', () => {
  it('마련하고자 목적을 세운 문장을 A-36으로 짚는다', () => {
    expect(idsOf('본 사업은 음성 데이터를 수집해 방언 분포 지도의 기반을 마련하고자 한다.', '논문')).toContain('A-36');
    expect(idsOf('농가 소득 증대 방안을 마련하고자 오는 14일 간담회를 연다.', '보고서')).toContain('A-36');
    expect(idsOf('학습 평가 자원을 마련하고자 하였으며 말뭉치를 공개했다.', '논문')).toContain('A-36');
  });

  it('마련할 계획·예정으로 미루는 문장을 A-36으로 짚는다', () => {
    expect(idsOf('추모 전시로 나라 사랑의 의미를 되새기는 계기를 마련할 계획이다.', '보고서')).toContain('A-36');
    expect(idsOf('업계 의견을 수렴해 세부 실행계획을 마련할 예정이다.', '보고서')).toContain('A-36');
    expect(idsOf('근로 여건을 개선하는 대책을 병행 마련할 것을 지시에 담았다.', '보고서')).toContain('A-36');
  });

  it('마련하는 데 쓸 자료와 마련해 나가겠다는 다짐을 A-36으로 짚는다', () => {
    expect(idsOf('맞춤형 교육 정책을 마련하는 데 기초 자료로 활용될 수 있다.', '논문')).toContain('A-36');
    expect(idsOf('지역 의료 기반 확충을 위한 지원 방안을 함께 마련해 나가겠습니다.', '메일')).toContain('A-36');
  });

  it('이미 마련한 구체적인 결과와 진행 중인 일은 A-36으로 짚지 않는다', () => {
    expect(idsOf('정부는 범부처 합동 전략을 마련하였다.', '보고서')).not.toContain('A-36');
    expect(idsOf('대응 방안을 마련하고 결과를 발표했다.', '보고서')).not.toContain('A-36');
    expect(idsOf('이번 행사를 위해 전문 위원회를 마련하였다.', '보고서')).not.toContain('A-36');
  });

  it('마련하겠습니다 다짐과 일상적인 마련은 A-36으로 짚지 않는다', () => {
    expect(idsOf('재발 방지 대책을 시스템적으로 마련하겠습니다.', '메일')).not.toContain('A-36');
    expect(idsOf('청년들의 목돈 마련을 돕는 적금을 안내했다.', '일반')).not.toContain('A-36');
  });
});
