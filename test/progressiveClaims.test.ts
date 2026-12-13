import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { ruleCatalog } from '../src/engine/rules/catalog';
import { HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_PROSE, HUMAN_REPORTED_PROSE } from './qualityCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const spansOf = (text: string, ruleId: string, genre: '일반' | '논문' | '보고서' = '일반'): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => text.slice(span.start, span.end));

const RECEIVED_PROGRESSIVE = /(?:주목|관심|평가|인정|호평|각광|사랑|환영|신뢰)(?:을|를)?\s?받(?:고|으며)\s?있/;

const HUMAN_ALL = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_PARAGRAPH_PROSE, ...HUMAN_REPORTED_PROSE, ...HUMAN_MAIL_PROSE, ...REALISTIC_HUMAN_PROSE];

describe('숫자 없는 진행형 단정', () => {
  it('"주목을 받고 있습니다"와 "인정받고 있습니다" 같은 평가 진행형을 A-25로 짚는다', () => {
    const text = '이 기술은 전 세계에서 주목을 받고 있습니다. 성능은 전문가들로부터 높은 평가를 받고 있습니다. 디자인은 국제 어워드에서 인정받고 있습니다.';
    expect(spansOf(text, 'A-25')).toEqual(['주목을 받고 있습니다', '평가를 받고 있습니다', '인정받고 있습니다']);
  });

  it('"증가하고 있습니다"와 "늘어나고 있습니다"를 E-10으로 짚는다', () => {
    const text = '앱 사용률이 크게 증가하고 있습니다. 구독 서비스 이용이 빠르게 증가하고 있습니다. 온라인 강의 수강생이 늘어나고 있습니다.';
    expect(spansOf(text, 'E-10')).toEqual(['증가하고 있습니다', '증가하고 있습니다', '늘어나고 있습니다']);
  });

  it('"상승하고 있다"를 E-10으로 짚는다', () => {
    const text = '지구 온도는 지속적으로 상승하고 있다. 바닷물의 온도는 꾸준히 상승하고 있습니다.';
    expect(spansOf(text, 'E-10', '보고서')).toEqual(['상승하고 있다', '상승하고 있습니다']);
  });

  it('숫자가 붙은 증가 문장은 E-10으로 짚지 않는다', () => {
    expect(spansOf('수출액은 지난해보다 12% 증가하고 있습니다. 쌀 생산량은 3% 줄었습니다.', 'E-10')).toEqual([]);
    expect(spansOf('가입자는 열두 퍼센트 증가하고 있다. 다음 분기 표를 확인했다.', 'E-10')).toEqual([]);
  });

  it('과거 수상과 실제 지원을 받는 문장은 A-25로 짚지 않는다', () => {
    expect(spansOf('그는 영화제에서 대상을 받았다. 농부는 정부 지원을 받고 있다. 올해 수확은 3월까지 끝났다.', 'A-25')).toEqual([]);
  });

  it('논문 장르에서는 증가 진행형을 E-10으로 짚지 않는다', () => {
    expect(spansOf('앱 사용률이 크게 증가하고 있습니다.', 'E-10', '논문')).toEqual([]);
  });

  it('사람 표본 전체에서 새 진행형이 오탐으로 걸리지 않는다', () => {
    expect(HUMAN_ALL.flatMap((text) => spansOf(text, 'E-10'))).toEqual([]);
    expect(HUMAN_ALL.flatMap((text) => spansOf(text, 'A-25').filter((span) => RECEIVED_PROGRESSIVE.test(span)))).toEqual([]);
  });

  it('처방이 수치와 평가 기준을 붙이라고 적는다', () => {
    const rules = ruleCatalog('일반');
    expect(rules.find((rule) => rule.id === 'E-10')?.prescription).toContain('몇 퍼센트');
    expect(rules.find((rule) => rule.id === 'A-25')?.prescription).toContain('주목을 받고 있습니다');
  });
});
