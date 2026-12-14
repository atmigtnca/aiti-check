import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-39').length;

describe('논문의 목적 종결 공식을 A-39로 짚음', () => {
  it('"사업을 목적으로 한다"처럼 목적 종결형을 A-39로 짚는다', () => {
    expect(countOf('이 연구는 방언 지도를 구축하는 사업을 목적으로 한다.', '논문')).toBe(1);
    expect(countOf('본 논문은 등급 체계를 재검토하는 것을 목적으로 한다.', '논문')).toBe(1);
  });

  it('"세우는 데 목적이 있다"처럼 데 목적 종결형을 A-39로 짚는다', () => {
    expect(countOf('공공 교재의 활용 실태를 살피고 개발 계획을 세우는 데 목적이 있다.', '논문')).toBe(1);
    expect(countOf('현장에서의 활용도를 높이는 데 목적이 있다.', '논문')).toBe(1);
  });

  it('목적을 명사구로 잇거나 수식어를 넣어 쓴 문장은 A-39로 짚지 않는다', () => {
    expect(countOf('최근에 자연어 이해에 대한 평가를 목적으로 벤치마크가 발표되었다.', '논문')).toBe(0);
    expect(countOf('발음을 확인할 수 있도록 하는 데 이차적인 목적이 있다.', '논문')).toBe(0);
    expect(countOf('진단을 목적으로 하는 이외의 운행이 제한된다.', '논문')).toBe(0);
  });

  it('논문이 아닌 글에서는 같은 목적 종결형을 A-39로 짚지 않는다', () => {
    expect(countOf('이 연구는 방언 지도를 구축하는 사업을 목적으로 한다.', '일반')).toBe(0);
    expect(countOf('개발 계획을 세우는 데 목적이 있다.', '메일')).toBe(0);
  });
});
