import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-39').length;

describe('논문의 "본 연구는" 자기지시 서술', () => {
  it('논문에서 목적 공식으로 쓴 본 연구는을 A-39로 짚는다', () => {
    expect(countOf('본 연구는 환율의 결정 요인을 정리하고 주요 환율 제도를 비교하여 살펴보고자 한다.', '논문')).toBe(1);
    expect(countOf('본 연구는 전국 방언 지도를 구축하는 사업을 목적으로 한다.', '논문')).toBe(1);
  });

  it('논문에서 본 보고서는 자기지시도 A-39로 짚는다', () => {
    expect(countOf('본 보고서는 발생 원인을 분석하고 그 영향을 검토하는 것을 목적으로 한다.', '논문')).toBe(1);
  });

  it('같은 문장을 두 차례 쓰면 두 번 짚는다', () => {
    expect(countOf('본 연구는 자료를 수집하였다. 본 연구는 그 결과를 분석하였다.', '논문')).toBe(2);
  });

  it('일반·보고서·메일에서는 본 연구는을 A-39로 짚지 않는다', () => {
    expect(countOf('본 연구는 환율의 결정 요인을 살펴보고자 한다.', '일반')).toBe(0);
    expect(countOf('본 보고서는 발생 원인을 목적으로 한다.', '보고서')).toBe(0);
    expect(countOf('본 연구는 자료를 수집하였다.', '메일')).toBe(0);
  });

  it('자기지시 없이 목적만 말한 문장은 A-39로 짚지 않는다', () => {
    expect(countOf('이 글은 환율의 결정 요인을 살펴보고자 한다.', '논문')).toBe(0);
    expect(countOf('자료를 수집하여 결과를 분석하였다.', '논문')).toBe(0);
  });
});
