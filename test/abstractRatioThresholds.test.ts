import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const abstractWarnings = (text: string, genre: Genre) =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-ABSTRACT-ASSERTION');

const ABSTRACT_CLAIMS = '좋은 리더는 구성원의 의견을 존중합니다. 열린 소통은 팀의 신뢰를 높입니다.';
const ANCHORED = [
  '우리 회사는 지난 분기에 회의를 40% 줄였다.',
  '신규 입사자는 첫 주에 노트북을 받습니다.',
  '회의실은 3층에 있습니다.',
  '점심 시간은 12시에 시작합니다.',
  '출근 기록은 오전 9시에 마감됩니다.',
  '주차장은 지하 2층에 40면 있습니다.',
];
const MAXIMS = '디지털 전환은 기업의 경쟁력을 결정하는 핵심 요소이다. 데이터 활용은 조직의 성과를 높이는 핵심이다. 혁신은 성장을 이끄는 힘이다.';
const REPORT_ANCHORED = [
  '2024년 매출은 1200억 원으로 전년보다 늘었다.',
  '수출액은 3억 달러를 기록해 역대 최고였다.',
  '조사 대상은 전국 1200개 기업이다.',
  '응답자 850명 중 62%가 참여했다.',
  '연구 기간은 2023년 3월부터 2024년 2월까지였다.',
  '표본 오차는 ±2.5%포인트이다.',
];

describe('구체적 근거 없는 단언 경고 비율 문턱', () => {
  it('일반 글에서 단언이 다섯 문장 중 둘(40%)이면 경고한다', () => {
    const text = [ABSTRACT_CLAIMS, ...ANCHORED.slice(0, 3)].join(' ');
    expect(abstractWarnings(text, '일반')).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', value: 2 }]);
  });

  it('메일 글에서 단언이 다섯 문장 중 둘(40%)이면 경고한다', () => {
    const text = [ABSTRACT_CLAIMS, ...ANCHORED.slice(0, 3)].join(' ');
    expect(abstractWarnings(text, '메일')).toHaveLength(1);
  });

  it('일반 글에서 단언이 여섯 문장 중 둘(33%)이면 경고하지 않는다', () => {
    const text = [ABSTRACT_CLAIMS, ...ANCHORED.slice(0, 4)].join(' ');
    expect(abstractWarnings(text, '일반')).toEqual([]);
  });

  it('보고서에서 일반론이 여섯 문장 중 셋(50%)이면 경고한다', () => {
    const text = [MAXIMS, ...REPORT_ANCHORED.slice(0, 3)].join(' ');
    expect(abstractWarnings(text, '보고서')).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', value: 3 }]);
  });

  it('논문에서 일반론이 여섯 문장 중 셋(50%)이면 경고한다', () => {
    const text = [MAXIMS, ...REPORT_ANCHORED.slice(0, 3)].join(' ');
    expect(abstractWarnings(text, '논문')).toHaveLength(1);
  });

  it('보고서에서 일반론이 아홉 문장 중 셋(33%)이면 경고하지 않는다', () => {
    const text = [MAXIMS, ...REPORT_ANCHORED].join(' ');
    expect(abstractWarnings(text, '보고서')).toEqual([]);
  });
});
