import { describe, expect, it } from 'vitest';
import { describeSentenceNumbers, sentenceRangeOf } from '../src/engine/sentenceRange';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';
import { AI_ABSTRACT_ASSERTION_PROSE } from './abstractAssertionCorpus';
import { AI_MAXIM_PROSE, AI_UNSUPPORTED_REPORT_PROSE } from './abstractMaximCorpus';
import { AI_MAIL_PROSE, HUMAN_MAIL_PROSE } from './mailFormulaCorpus';
import { AI_TEASER_PROSE } from './metaQuestionCorpus';
import { AI_BLOG_PROSE } from './qualityCorpus';

const warningOf = (text: string, id: string, genre: Genre = '일반') => analyze(text, genre).warnings.find((warning) => warning.id === id);

describe('문장 번호 묶음 표기', () => {
  it('이어진 번호는 구간으로, 떨어진 번호는 쉼표로 적는다', () => {
    expect(describeSentenceNumbers([2, 3, 4, 6])).toBe('2~4, 6번째');
    expect(describeSentenceNumbers([1])).toBe('1번째');
    expect(describeSentenceNumbers([5, 4, 4, 6])).toBe('4~6번째');
  });

  it('구간이 일곱 개를 넘으면 앞의 여섯 구간만 적고 나머지를 센다', () => {
    expect(describeSentenceNumbers([1, 3, 5, 7, 9, 11, 13, 15])).toBe('1, 3, 5, 7, 9, 11번째 외 2구간');
  });

  it('빈 목록에는 범위가 없고 표기도 비어 있다', () => {
    expect(sentenceRangeOf([])).toBeUndefined();
    expect(describeSentenceNumbers([])).toBe('');
  });

  it('범위는 가장 앞 문장과 가장 뒤 문장을 담는다', () => {
    expect(sentenceRangeOf([7, 2, 5])).toEqual({ first: 2, last: 7 });
  });
});

describe('문서 경고의 걸린 문장 안내', () => {
  it('떨어진 단언 문장의 번호와 범위를 함께 알려 준다', () => {
    const text = '좋은 리더는 구성원의 의견을 존중합니다. 지난주 회의에서 팀장은 일정을 확인했습니다. 신뢰는 결국 성과로 이어집니다.';
    const warning = warningOf(text, 'M-ABSTRACT-ASSERTION');
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 3 });
    expect(warning?.message).toContain('걸린 문장: 1, 3번째');
  });

  it('이어진 단언 문장은 구간 하나로 적는다', () => {
    const text = '좋은 리더는 구성원의 의견을 존중합니다. 열린 소통은 팀의 신뢰를 높입니다. 신뢰는 결국 성과로 이어집니다.';
    const warning = warningOf(text, 'M-ABSTRACT-ASSERTION');
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 3 });
    expect(warning?.message).toContain('걸린 문장: 1~3번째');
  });

  it('보고서 일반론 경고도 문장 번호를 담는다', () => {
    const text = AI_UNSUPPORTED_REPORT_PROSE[0];
    const warning = warningOf(text, 'M-ABSTRACT-ASSERTION', '보고서');
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 4 });
    expect(warning?.message).toContain('걸린 문장: 1~4번째');
  });

  it('도입 인사말과 마무리 인사 경고가 각 문장 번호를 짚는다', () => {
    const opener = warningOf('오늘은 재테크 초보자를 위한 습관을 정리해 보겠습니다. 수입과 지출을 기록한다. 비상금을 마련한다.', 'M-META-OPEN');
    expect(opener?.sentenceRange).toEqual({ first: 1, last: 1 });
    expect(opener?.message).toContain('걸린 문장: 1번째');

    const closer = warningOf('본문이다. 확인해 보자. 지금까지 방법을 알아보았습니다. 여러분의 생각은 어떠신가요? 댓글로 알려 주세요.', 'M-META-CLOSE');
    expect(closer?.sentenceRange).toEqual({ first: 4, last: 5 });
    expect(closer?.message).toContain('걸린 문장: 4~5번째');
  });

  it('수사 의문문 경고가 문장 번호를 짚는다', () => {
    const text = '작은 습관을 바꾸는 일은 생각보다 어렵다. 그렇다면 우리는 무엇을 먼저 바꿔야 할까요? 기록을 줄이고 회의를 줄이는 일부터 시작한다. 바뀐 점을 매주 확인한다.';
    const warning = warningOf(text, 'M-META-QUESTION');
    expect(warning?.sentenceRange).toEqual({ first: 2, last: 2 });
    expect(warning?.message).toContain('걸린 문장: 2번째');
  });

  it('메일 형식 문장 경고가 떨어진 문장 번호를 짚는다', () => {
    const warning = warningOf(AI_MAIL_PROSE[0], 'M-MAIL-FORMULA', '메일');
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 5 });
    expect(warning?.message).toContain('걸린 문장: 1, 5번째');
  });

  it('표본에서 나온 경고의 범위는 문장 수 안에 있고 앞뒤가 뒤집히지 않는다', () => {
    const cases: Array<[string, Genre]> = [
      ...AI_ABSTRACT_ASSERTION_PROSE.map((text) => [text, '일반'] as [string, Genre]),
      ...AI_MAXIM_PROSE.map((text) => [text, '일반'] as [string, Genre]),
      ...AI_TEASER_PROSE.map((text) => [text, '일반'] as [string, Genre]),
      ...AI_BLOG_PROSE.map((text) => [text, '일반'] as [string, Genre]),
      ...AI_MAIL_PROSE.map((text) => [text, '메일'] as [string, Genre]),
      ...HUMAN_MAIL_PROSE.map((text) => [text, '메일'] as [string, Genre]),
    ];
    let ranged = 0;
    for (const [text, genre] of cases) {
      const result = analyze(text, genre);
      const count = result.doc.proseSentences().length;
      for (const warning of result.warnings) {
        if (!warning.sentenceRange) continue;
        ranged++;
        expect(warning.sentenceRange.first, `${warning.id}: ${text}`).toBeGreaterThanOrEqual(1);
        expect(warning.sentenceRange.last, `${warning.id}: ${text}`).toBeLessThanOrEqual(count);
        expect(warning.sentenceRange.first, `${warning.id}: ${text}`).toBeLessThanOrEqual(warning.sentenceRange.last);
        expect(warning.message).toContain('걸린 문장: ');
      }
    }
    expect(ranged).toBeGreaterThan(6);
  });
});
