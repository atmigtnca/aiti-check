import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const warningsOf = (text: string, genre?: '일반' | '보고서') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-META-OPEN' || warning.id === 'M-META-CLOSE');

describe('결론부터 말하면 도입 예고', () => {
  it('결론부터 말하면으로 시작하는 첫 문단을 도입 예고로 짚는다', () => {
    const warnings = warningsOf('결론부터 말하면 이 정책은 실패했다. 근거는 셋이다. 첫째 자료가 없다.').filter(
      (warning) => warning.id === 'M-META-OPEN',
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
  });

  it('결론부터 말씀드리면과 핵심만 말씀드리면 변형도 짚는다', () => {
    expect(warningsOf('결론부터 말씀드리면 표본이 적어 비교할 수 없다.').some((warning) => warning.id === 'M-META-OPEN')).toBe(true);
    expect(warningsOf('핵심만 말씀드리면 문제는 자료다. 표본이 적다.').some((warning) => warning.id === 'M-META-OPEN')).toBe(true);
    expect(warningsOf('간단히 말하면 문제는 표본이다. 자료가 적다.').some((warning) => warning.id === 'M-META-OPEN')).toBe(true);
  });

  it('첫 문단이 아닌 곳의 결론부터 말하면은 짚지 않는다', () => {
    const text = '자료는 셋으로 모았다. 표는 만들었다.\n\n결론부터 말하면 표본이 적다. 비교는 어렵다.';
    expect(warningsOf(text).filter((warning) => warning.id === 'M-META-OPEN')).toEqual([]);
  });

  it('보고서 장르에서는 같은 도입을 요약으로 보고 짚지 않는다', () => {
    expect(warningsOf('결론부터 말씀드리면 표본이 적어 비교할 수 없다.', '보고서').filter((warning) => warning.id === 'M-META-OPEN')).toEqual([]);
  });
});

describe('읽어주셔서 감사합니다 종결', () => {
  it('긴 글 읽어주셔서 감사합니다로 끝나는 글을 마무리 인사로 짚는다', () => {
    const warnings = warningsOf('자료를 정리했다. 긴 글 읽어주셔서 감사합니다.').filter((warning) => warning.id === 'M-META-CLOSE');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].message).toContain('읽어주셔서 감사합니다');
  });

  it('방문해 주셔서 감사합니다 종결도 짚는다', () => {
    expect(warningsOf('자료를 정리했다. 방문해 주셔서 감사합니다.').some((warning) => warning.id === 'M-META-CLOSE')).toBe(true);
  });

  it('끝에서 세 번째 이전의 감사 문장은 종결로 보지 않는다', () => {
    const text = '읽어주셔서 감사합니다. 자료는 셋으로 모았다. 표는 만들었다. 비교는 뒤로 미룬다.';
    expect(warningsOf(text).filter((warning) => warning.id === 'M-META-CLOSE')).toEqual([]);
  });

  it('받는 사람 없이 감사합니다만으로 끝나는 문장은 짚지 않는다', () => {
    expect(warningsOf('자료를 정리했다. 항상 감사합니다.')).toEqual([]);
    expect(warningsOf('도움을 받아 감사합니다. 자료를 정리했다. 표를 만들었다.')).toEqual([]);
  });
});

describe('사람 글 오탐', () => {
  it('사람 글 표본에서는 결론 예고도 독자 감사 종결도 만들지 않는다', () => {
    const human = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_MAIL_PROSE, ...POLITE_HUMAN_PROSE, ...REALISTIC_HUMAN_PROSE];
    for (const text of human) expect(warningsOf(text), text).toEqual([]);
  });
});
