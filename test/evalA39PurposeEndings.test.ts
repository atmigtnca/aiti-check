import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '논문') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-39').length;

describe('목적으로 합니다 종결의 목적 공식', () => {
  it('제품 수명을 분석하는 것을 목적으로 합니다를 A-39로 짚는다', () => {
    expect(countOf('제품 수명을 분석하는 것을 목적으로 합니다.')).toBe(1);
  });

  it('목적으로 하고 있습니다와 하고 있다와 하고 있으며도 A-39로 짚는다', () => {
    expect(countOf('현장 의견을 모으는 것을 목적으로 하고 있습니다.')).toBe(1);
    expect(countOf('현장 의견을 모으는 것을 목적으로 하고 있다.')).toBe(1);
    expect(countOf('현장 의견을 모으는 것을 목적으로 하고 있으며 자료를 정리한다.')).toBe(1);
  });

  it('목적으로 하였다와 했습니다와 할 것입니다도 A-39로 짚는다', () => {
    expect(countOf('원인을 밝히는 것을 목적으로 하였다.')).toBe(1);
    expect(countOf('원인을 밝히는 것을 목적으로 했습니다.')).toBe(1);
    expect(countOf('원인을 밝히는 것을 목적으로 할 것입니다.')).toBe(1);
  });

  it('데 목적이 있었다도 A-39로 짚는다', () => {
    expect(countOf('활용 실태를 살피는 데 목적이 있었다.')).toBe(1);
  });

  it('목적으로 하는 이외의 운행과 목적으로 벤치마크가 발표되었다는 A-39로 걸지 않는다', () => {
    expect(countOf('진단을 목적으로 하는 이외의 운행이 제한된다.')).toBe(0);
    expect(countOf('최근에 자연어 이해에 대한 평가를 목적으로 벤치마크가 발표되었다.')).toBe(0);
  });

  it('목적으로 한다와 데 목적이 있다는 종전대로 A-39로 짚는다', () => {
    expect(countOf('방언 지도를 구축하는 사업을 목적으로 한다.')).toBe(1);
    expect(countOf('개발 계획을 세우는 데 목적이 있다.')).toBe(1);
  });

  it('논문이 아닌 글에서는 목적으로 합니다를 A-39로 짚지 않는다', () => {
    expect(countOf('제품 수명을 분석하는 것을 목적으로 합니다.', '일반')).toBe(0);
    expect(countOf('제품 수명을 분석하는 것을 목적으로 합니다.', '보고서')).toBe(0);
    expect(countOf('제품 수명을 분석하는 것을 목적으로 합니다.', '메일')).toBe(0);
  });
});
