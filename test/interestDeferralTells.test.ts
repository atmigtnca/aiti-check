import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const warningsOf = (text: string, genre?: '일반' | '보고서' | '논문') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-META-OPEN' || warning.id === 'M-META-CLOSE');

const INTEREST_AI =
  '흥미로운 점은, 같은 정책을 도입한 두 도시에서 전혀 다른 결과가 나타났다는 것입니다. 이는 정책의 성공이 실행에 달려 있음을 시사합니다.';
const DEFERRAL_AI =
  '결국 선택은 독자의 몫으로 남습니다. 어떤 방식을 고를지는 각자의 상황에 따라 달라질 것입니다.';

describe('흥미로운 점은 도입과 시사 종결', () => {
  it('흥미로운 점은으로 시작하고 이는 시사합니다로 잇는 첫 문단을 도입 예고로 짚는다', () => {
    const warnings = warningsOf(INTEREST_AI).filter((warning) => warning.id === 'M-META-OPEN');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
    expect(warnings[0].sentenceRange).toEqual({ first: 1, last: 1 });
  });

  it('흥미로운 것은 뒤에 보여줍니다로 잇는 변형도 짚는다', () => {
    const text = '흥미로운 것은 두 도시의 결과가 정반대였다는 점입니다. 이 결과는 제도의 설계보다 운영이 결과를 가른다는 것을 보여줍니다.';
    expect(warningsOf(text).some((warning) => warning.id === 'M-META-OPEN')).toBe(true);
  });

  it('흥미로운 점은만 있고 시사하는 다음 문장이 없으면 짚지 않는다', () => {
    expect(warningsOf('흥미로운 점은 자료의 한계다. 표본이 적어 두 도시를 비교하기 어렵다.')).toEqual([]);
    expect(warningsOf('흥미로운 점은 자료의 한계가 분명하다는 것이다. 표본이 적어 두 도시를 비교하기 어렵다.')).toEqual([]);
  });

  it('첫 문단이 아닌 곳의 흥미로운 점은 도입은 짚지 않는다', () => {
    const text = '자료는 두 도시에서 모았다. 표본은 적었다.\n\n흥미로운 점은, 결과가 갈렸다는 것입니다. 이는 실행의 중요성을 시사합니다.';
    expect(warningsOf(text).filter((warning) => warning.id === 'M-META-OPEN')).toEqual([]);
  });

  it('논문 장르에서는 같은 도입을 학술 문체로 보고 짚지 않는다', () => {
    expect(warningsOf(INTEREST_AI, '논문').filter((warning) => warning.id === 'M-META-OPEN')).toEqual([]);
    expect(warningsOf(INTEREST_AI, '보고서').filter((warning) => warning.id === 'M-META-OPEN')).toEqual([]);
  });
});

describe('독자에게 선택을 미루는 종결', () => {
  it('선택은 독자의 몫으로 남습니다로 끝나는 글을 마무리 예고로 짚는다', () => {
    const warnings = warningsOf(DEFERRAL_AI).filter((warning) => warning.id === 'M-META-CLOSE');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBeGreaterThanOrEqual(1);
    expect(warnings[0].message).toContain('독자의 몫');
  });

  it('선택은 여러분 손에 달려 있습니다와 답은 독자에게 맡기겠습니다도 짚는다', () => {
    expect(warningsOf('자료를 정리했다. 선택은 여러분 손에 달려 있습니다.').some((warning) => warning.id === 'M-META-CLOSE')).toBe(true);
    expect(warningsOf('자료를 정리했다. 답은 독자에게 맡기겠습니다.').some((warning) => warning.id === 'M-META-CLOSE')).toBe(true);
  });

  it('끝에서 세 번째 이전의 독자의 몫 문장은 종결로 보지 않는다', () => {
    const text = '선택은 독자의 몫으로 남는다. 자료를 더 모아야 한다. 표본을 늘려 비교한다. 결론은 뒤로 미룬다.';
    expect(warningsOf(text).filter((warning) => warning.id === 'M-META-CLOSE')).toEqual([]);
  });

  it('각자의 몫으로 끝나는 사람 문장은 짚지 않는다', () => {
    expect(warningsOf('이 글은 자료를 정리한 것이다. 선택은 각자의 몫이다.')).toEqual([]);
  });
});

describe('사람 글 오탐', () => {
  it('사람 글 표본에서는 흥미로운 도입도 독자 몫 종결도 만들지 않는다', () => {
    const human = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_MAIL_PROSE, ...POLITE_HUMAN_PROSE, ...REALISTIC_HUMAN_PROSE];
    for (const text of human) expect(warningsOf(text), text).toEqual([]);
  });
});
