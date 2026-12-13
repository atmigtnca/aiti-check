import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const abstractWarnings = (text: string, genre: '보고서' | '논문' | '일반') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-ABSTRACT-ASSERTION');

const REPORT_THREE_PLAIN = [
  '이 투자는 지역 경제 성장을 높이다. 민간 부문의 발전을 넓히다. 시민의 신뢰를 만들다.',
  '이 조정은 운영 비용을 줄이다. 업무 과정을 줄이다. 관리 부담을 줄이다.',
  '이 계획은 시민 참여를 이끌다. 사업 성과를 높이다. 지역 활력을 만들다.',
];
const REPORT_THREE_FUSED = [
  '이 투자는 지역 경제 성장을 높인다. 민간 부문의 발전을 넓힌다. 시민의 신뢰를 만든다.',
  '이 조정은 운영 비용을 줄인다. 업무 과정을 줄인다. 관리 부담을 줄인다.',
  '이 계획은 시민 참여를 이끈다. 사업 성과를 높인다. 지역 활력을 만든다.',
];
const REPORT_PAIR_PLAIN = [
  '이 전략은 지역 경제 성장을 높이다. 시민의 삶의 질을 높이다.',
  '이 정책은 시민의 신뢰를 만들다. 지역 사회의 발전을 이끌다.',
  '이 조정은 운영 비용을 줄이다. 관리 부담을 줄이다.',
];
const REPORT_PAIR_FUSED = [
  '이 전략은 지역 경제 성장을 높인다. 시민의 삶의 질을 높인다.',
  '이 정책은 시민의 신뢰를 만든다. 지역 사회의 발전을 이끈다.',
  '이 조정은 운영 비용을 줄인다. 관리 부담을 줄인다.',
];
const HUMAN_REPORT = [
  '지난해 설문에서 응답자의 68%가 대기 시간이 줄었다고 답했다. 같은 기간 비용은 12% 감소했다.',
  '이 공장은 올해 생산량을 높였다. 내년에는 설비를 넓힐 계획이다.',
  '연구팀은 표본 214명을 분석해 프로그램이 만족도를 높였다는 결론을 냈다. 효과는 지역별로 달랐다.',
  '새 도로는 지난해 개통되어 통행 시간을 줄였다. 올해는 접근성이 개선되었다.',
];

describe('융합형 종결로 쓴 추상 단언', () => {
  it('높인다·넓힌다·만든다·줄인다·이끈다로 쓴 보고서 세 문장도 일반론으로 경고한다', () => {
    for (const text of REPORT_THREE_FUSED) expect(abstractWarnings(text, '보고서'), text).toHaveLength(1);
    for (const text of REPORT_THREE_PLAIN) expect(abstractWarnings(text, '보고서'), text).toHaveLength(1);
  });

  it('낮춘다·늘인다로 쓴 보고서도 일반론으로 경고한다', () => {
    expect(abstractWarnings('이 조치는 서비스 이용 기준을 낮춘다. 이 투자는 지원 규모를 늘인다. 다음 계획은 참여 범위를 넓힌다.', '보고서')).toHaveLength(1);
  });

  it('두 문장 보고서에서 높인다·줄인다·만든다·이끈다 혜택 단정도 경고한다', () => {
    for (const text of REPORT_PAIR_FUSED) expect(abstractWarnings(text, '보고서'), text).toHaveLength(1);
    expect(abstractWarnings(REPORT_PAIR_PLAIN[1], '보고서'), REPORT_PAIR_PLAIN[1]).toHaveLength(1);
  });

  it('목적을 서술하는 높이는 두 문장 보고서의 혜택 단정으로 세지 않는다', () => {
    expect(abstractWarnings('본 연구는 학생의 학습 동기를 높이는 방안을 탐구한다. 연구 결과는 수업 개선에 도움이 될 것으로 기대된다.', '논문')).toEqual([]);
  });

  it('일반 글에서 줄인다·만든다로 끝나는 평가 문장도 근거 없는 단언으로 센다', () => {
    expect(abstractWarnings('이 방식은 업무 효율을 높인다. 자료 정리 시간을 줄인다. 팀 전체의 성과를 만든다.', '일반')).toHaveLength(1);
    expect(abstractWarnings('이 방식은 진입 문턱을 낮춘다. 자료 정리 시간을 줄인다. 팀 전체의 성과를 만든다.', '일반')).toHaveLength(1);
  });

  it('융합형이 한 문장뿐인 보고서는 경고하지 않는다', () => {
    expect(abstractWarnings('이 투자는 지역 경제 성장을 높인다. 올해 예산은 214억 원으로 확정됐다. 나머지 사업은 내년 일정에 따라 추진한다.', '보고서')).toEqual([]);
    expect(abstractWarnings('이 전략은 지역 경제 성장을 높인다. 올해 예산은 214억 원으로 확정됐다.', '보고서')).toEqual([]);
  });

  it('과거형과 수치가 붙은 사람 보고서 문장은 경고하지 않는다', () => {
    for (const text of HUMAN_REPORT) expect(abstractWarnings(text, '보고서'), text).toEqual([]);
  });

  it('과거형으로 쓴 사람 일상 문장은 경고하지 않는다', () => {
    expect(abstractWarnings('그는 매일 아침 산책로를 넓혔다. 새로 심은 나무가 그늘을 만들었다. 아버지는 그늘에서 신문을 읽었다.', '일반')).toEqual([]);
  });
});
