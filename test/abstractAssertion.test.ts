import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WARNING_ACTIONS } from '../src/prompt/exportTemplate';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_ABSTRACT_ASSERTION_PROSE, HUMAN_ANCHORED_PROSE } from './abstractAssertionCorpus';
import { AI_MAXIM_PROSE, AI_UNSUPPORTED_PAPER_PROSE, AI_UNSUPPORTED_REPORT_PROSE, HUMAN_FORMAL_GENRES, HUMAN_FORMAL_PROSE } from './abstractMaximCorpus';
import { AI_UNSUPPORTED_PAPER_PAIR_PROSE, AI_UNSUPPORTED_REPORT_PAIR_PROSE, HUMAN_FORMAL_PAIR_GENRES, HUMAN_FORMAL_PAIR_PROSE } from './reportPairCorpus';

const abstractWarnings = (text: string, genre: '보고서' | '논문' | '일반' | '메일' = '일반') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-ABSTRACT-ASSERTION');

describe('구체적 근거 없는 단언 경고', () => {
  it('평가로만 끝나는 문장이 두 개 이상이고 절반을 넘으면 경고한다', () => {
    const text = '좋은 리더는 구성원의 의견을 존중합니다. 열린 소통은 팀의 신뢰를 높입니다. 신뢰는 결국 성과로 이어집니다.';
    expect(abstractWarnings(text)).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', name: '구체적 근거 없는 단언', value: 3 }]);
  });

  it('숫자·고유명사·인용·직접 겪은 일이 붙은 문장은 단언으로 세지 않는다', () => {
    const text = '회의를 줄이면 생산성이 높아진다. 우리 회사는 지난 분기에 회의를 40% 줄였다. 대신 문서로 공유하는 시간이 늘었다.';
    expect(abstractWarnings(text)).toEqual([]);
  });

  it('세 문장 미만이거나 단언이 한 문장뿐이면 경고하지 않는다', () => {
    expect(abstractWarnings('좋은 리더는 구성원의 의견을 존중합니다. 열린 소통은 팀의 신뢰를 높입니다.')).toEqual([]);
    expect(abstractWarnings('좋은 리더는 구성원의 의견을 존중합니다. 지난주 회의에서 팀장은 일정을 확인했습니다. 참석자는 네 명이었습니다.')).toEqual([]);
  });

  it('평가로 끝나는 문장만으로는 보고서와 논문을 경고하지 않는다', () => {
    const text = '디지털 전환은 기업의 경쟁력을 결정하는 핵심 요소이다. 데이터를 통해 새로운 가치를 창출할 수 있다. 유연한 조직 문화가 혁신을 이끈다.';
    expect(abstractWarnings(text, '보고서')).toEqual([]);
    expect(abstractWarnings(text, '논문')).toEqual([]);
    expect(abstractWarnings(text, '일반')).toHaveLength(1);
  });

  it('AI 표본 세 편은 모두 경고하고 근거가 붙은 사람 표본 네 편은 경고하지 않는다', () => {
    for (const text of AI_ABSTRACT_ASSERTION_PROSE) expect(abstractWarnings(text), text).toHaveLength(1);
    for (const text of HUMAN_ANCHORED_PROSE) expect(abstractWarnings(text), text).toEqual([]);
  });

  it('상투 표현 없이 일반론만 늘어놓은 짧은 글도 경고한다', () => {
    for (const text of AI_MAXIM_PROSE) {
      expect(abstractWarnings(text), text).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION' }]);
    }
    expect(abstractWarnings(AI_MAXIM_PROSE[1])[0].value).toBe(3);
    expect(abstractWarnings(AI_MAXIM_PROSE[0])[0].message).toContain('일반론');
  });

  it('보고서에서 수치 없는 일반론이 세 문장 이상이고 60%를 넘으면 경고한다', () => {
    for (const text of AI_UNSUPPORTED_REPORT_PROSE) expect(abstractWarnings(text, '보고서'), text).toHaveLength(1);
  });

  it('논문 초록이 자료 없이 권고만 세우면 경고한다', () => {
    for (const text of AI_UNSUPPORTED_PAPER_PROSE) expect(abstractWarnings(text, '논문'), text).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION' }]);
  });

  it('사람이 쓴 보고서와 논문은 수치·자료·관찰이 붙어 경고하지 않는다', () => {
    HUMAN_FORMAL_PROSE.forEach((text, index) => expect(abstractWarnings(text, HUMAN_FORMAL_GENRES[index]), text).toEqual([]));
  });

  it('보고서에서 일반론이 세 문장에 못 미치거나 60%를 넘지 않으면 경고하지 않는다', () => {
    const twoOfFour = '본 사업은 지역 경제 활성화에 기여할 것으로 기대된다. 주민 참여를 확대하는 것이 중요하다. 예산은 12억 원이다. 사업 기간은 3월부터 12월까지다.';
    expect(abstractWarnings(twoOfFour, '보고서')).toEqual([]);
    const twoOfThree = '주민 참여를 확대하는 것이 중요하다. 협력 체계를 구축해야 한다. 예산은 12억 원이다.';
    expect(abstractWarnings(twoOfThree, '보고서')).toEqual([]);
  });

  it('보고서 두 문장이 모두 혜택을 단정하는 일반론이면 경고한다', () => {
    for (const text of AI_UNSUPPORTED_REPORT_PAIR_PROSE) {
      expect(abstractWarnings(text, '보고서'), text).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', value: 2 }]);
    }
    expect(abstractWarnings(AI_UNSUPPORTED_REPORT_PAIR_PROSE[0], '보고서')[0].sentenceRange).toEqual({ first: 1, last: 2 });
  });

  it('논문 두 문장이 모두 혜택을 단정하는 일반론이면 경고한다', () => {
    for (const text of AI_UNSUPPORTED_PAPER_PAIR_PROSE) {
      expect(abstractWarnings(text, '논문'), text).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', value: 2 }]);
    }
  });

  it('사람이 쓴 보고서와 논문 두 문장은 목적 진술이나 구체적 자료가 있어 경고하지 않는다', () => {
    HUMAN_FORMAL_PAIR_PROSE.forEach((text, index) => expect(abstractWarnings(text, HUMAN_FORMAL_PAIR_GENRES[index]), text).toEqual([]));
  });

  it('혜택 술어 일반론이 한 문장뿐인 두 문장 보고서는 경고하지 않는다', () => {
    const mixed = '본 보고서는 정책의 실효성을 제고하기 위한 전략을 제시한다. 예산은 12억 원으로 편성되었다.';
    expect(abstractWarnings(mixed, '보고서')).toEqual([]);
    const purposeOnly = '이 보고서는 교육 정책의 방향을 제시한다. 연구 결과는 후속 정책 수립에 기여할 것으로 기대된다.';
    expect(abstractWarnings(purposeOnly, '보고서')).toEqual([]);
  });

  it('도모·제고·향상 술어로 쓴 보고서 세 문장도 일반론으로 경고한다', () => {
    const text = '본 보고서는 지속 가능한 발전을 도모한다. 관련 정책을 제고한다. 국민의 삶의 질을 향상시키는 데 기여할 것으로 기대된다.';
    expect(abstractWarnings(text, '보고서')).toMatchObject([{ id: 'M-ABSTRACT-ASSERTION', value: 3 }]);
  });

  it('고쳐 쓰기 프롬프트의 문서 전체 절에 경고와 고칠 행동을 적는다', () => {
    const result = analyze(AI_ABSTRACT_ASSERTION_PROSE[0]);
    const prompt = rewritePrompt(result);
    expect(prompt).toContain('[문서 전체]');
    expect(prompt).toContain('구체적 근거 없는 단언');
    expect(prompt).toContain(WARNING_ACTIONS['M-ABSTRACT-ASSERTION']);
  });
});
