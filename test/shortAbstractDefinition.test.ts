import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const abstractWarnings = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-ABSTRACT-ASSERTION');

describe('짧은 글의 은유·정의 단정 경고', () => {
  it('한 문장 은유 단정도 근거 없는 단언으로 경고하고 걸린 문장 범위를 적는다', () => {
    const warnings = abstractWarnings('창의성은 새로운 가치를 만드는 원동력입니다.');
    expect(warnings).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', value: 1, sentenceRange: { first: 1, last: 1 } }]);
    expect(warnings[0].message).toContain('은유나 정의로만 끝나는 문장이 1문장 중 1문장입니다');
    expect(warnings[0].message).toContain('걸린 문장: 1번째');
  });

  it('됩니다로 끝나는 기반 단정과 필수 요소 단정도 경고한다', () => {
    expect(abstractWarnings('신뢰는 모든 관계의 기반이 됩니다.')).toHaveLength(1);
    expect(abstractWarnings('데이터는 현대 사회의 필수 요소입니다.')).toHaveLength(1);
    expect(abstractWarnings('변화는 성장의 시작입니다.')).toHaveLength(1);
  });

  it('두 문장이 모두 은유·정의 단정이면 한 번만 경고하고 범위를 이룬다', () => {
    const warnings = abstractWarnings('혁신은 미래를 여는 열쇠입니다. 협력은 시너지를 창출하는 중요한 열쇠입니다.');
    expect(warnings).toMatchObject([{ value: 2, sentenceRange: { first: 1, last: 2 } }]);
    expect(warnings[0].message).toContain('2문장 중 2문장입니다');
    expect(warnings[0].message).toContain('걸린 문장: 1~2번째');
  });

  it('담화 표지를 건너뛰고 꾸준함 단정도 경고한다', () => {
    expect(abstractWarnings('한마디로 말씀드리면 꾸준함이 성공의 비결입니다.')).toHaveLength(1);
  });

  it('두 문장 중 하나가 구체적 사실이면 짧은 글 경고를 하지 않는다', () => {
    expect(abstractWarnings('창의성은 새로운 가치를 만드는 원동력입니다. 어제 회의에서 팀원 다섯 명이 새안을 냈습니다.')).toEqual([]);
    expect(abstractWarnings('혁신은 미래를 여는 열쇠입니다. 2024년 수출은 12% 늘었다.')).toEqual([]);
  });

  it('구체 대상을 가리키는 열쇠 문장은 경고하지 않는다', () => {
    expect(abstractWarnings('그 열쇠는 오래된 서랍을 여는 열쇠입니다.')).toEqual([]);
  });

  it('겪은 일을 말하는 짧은 글은 경고하지 않는다', () => {
    expect(abstractWarnings('나는 어제 서랍에서 낡은 열쇠를 찾았다. 어머니가 물려준 것이다.')).toEqual([]);
  });

  it('동사로 평가만 하는 두 문장은 종전대로 경고하지 않는다', () => {
    expect(abstractWarnings('좋은 리더는 구성원의 의견을 존중합니다. 열린 소통은 팀의 신뢰를 높입니다.')).toEqual([]);
  });

  it('교과서식 정의와 속담형 비유는 경고하지 않는다', () => {
    expect(abstractWarnings('환율은 서로 다른 통화의 교환 비율이다.', '논문')).toEqual([]);
    expect(abstractWarnings('건강은 가장 큰 재산입니다.')).toEqual([]);
    expect(abstractWarnings('시간은 금입니다.')).toEqual([]);
  });

  it('보고서와 논문의 한 문장 은유 단정도 경고한다', () => {
    expect(abstractWarnings('혁신은 미래를 여는 열쇠입니다.', '보고서')).toHaveLength(1);
    expect(abstractWarnings('신뢰는 모든 관계의 기반이 됩니다.', '논문')).toHaveLength(1);
  });

  it('세 문장 은유 단정은 종전 경로로 한 번만 경고한다', () => {
    const warnings = abstractWarnings('혁신은 미래를 여는 열쇠입니다. 창의성은 새로운 가치를 만드는 원동력입니다. 신뢰는 모든 관계의 기반이 됩니다.');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(3);
  });
});
