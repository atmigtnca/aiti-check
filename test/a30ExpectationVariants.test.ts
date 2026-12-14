import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const TARGETS: readonly string[] = [
  '밀거래 감시의 실효성이 크게 높아질 것으로 기대된다.',
  '전 국민 보험료가 절감될 것으로 기대된다.',
  '방언 자료가 교육 콘텐츠 개발에 기여할 수 있을 것으로 기대된다.',
  '학생이 실무 역량을 쌓을 수 있을 것으로 전망됩니다.',
  '수출 상담이 실제 계약으로 이어질 것으로 예상된다.',
];

const NON_TARGETS: readonly string[] = [
  '내일 새벽부터 비가 올 것으로 보인다.',
  '회의 결과를 보고할 것으로 알려졌다.',
  '그는 합격할 것으로 기대했다.',
  '지원을 받을 수 있을 것으로 보인다.',
];

const idsOf = (text: string, genre?: '보고서' | '논문' | '일반' | '메일') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('A-30 전망 공식의 될·질·수 있을 것으로 변형', () => {
  it('될 것으로와 질 것으로와 수 있을 것으로 기대·전망·예상을 모두 A-30으로 짚는다', () => {
    const missed = TARGETS.filter((text) => !idsOf(text).includes('A-30'));
    expect(missed).toEqual([]);
  });

  it('보인다와 알려졌다와 기대했다로 끝나는 문장은 A-30으로 짚지 않는다', () => {
    for (const text of NON_TARGETS) expect(idsOf(text), text).not.toContain('A-30');
  });

  it('보고서와 논문에서는 될 것으로 기대된다도 A-30으로 짚지 않는다', () => {
    expect(idsOf('정책을 통해 창출방안이 모색될 것으로 기대된다.', '보고서')).not.toContain('A-30');
    expect(idsOf('다양한 분야에 기여할 수 있을 것으로 기대된다.', '논문')).not.toContain('A-30');
  });

  it('할 것으로 기대된다는 기존 형태도 그대로 짚는다', () => {
    expect(idsOf('이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.')).toContain('A-30');
  });

  it('바로 앞에 금액이 붙은 전망은 근거 있는 수치로 보고 A-30으로 짚지 않는다', () => {
    expect(idsOf('전 국민 보험료가 2만~3만원 절감될 것으로 기대된다.')).not.toContain('A-30');
    expect(idsOf('수출이 12% 늘어날 것으로 기대된다.')).not.toContain('A-30');
  });

  it('멀리 떨어진 숫자는 전망 근거로 치지 않고 그대로 A-30으로 짚는다', () => {
    expect(idsOf('연간 5400억원 규모의 과잉진료가 줄어들고 보험료가 절감될 것으로 기대된다.')).toContain('A-30');
  });
});
