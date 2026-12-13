import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const hitsOf = (text: string) =>
  analyze(text, '논문')
    .spans.filter((span) => span.ruleId === 'A-39')
    .map((span) => [span.ruleId, span.severity, span.weight]);

describe('본 연구는 자기지시 서술의 무게', () => {
  it('본 연구는 목적 공식은 한 번이면 S1으로 셈', () => {
    expect(hitsOf('본 연구는 환율의 결정 요인을 정리하고 주요 환율 제도를 비교하여 살펴보고자 한다.')).toEqual([
      ['A-39', 'S1', 6],
    ]);
  });

  it('본 보고서는 자기지시와 목적 종결형을 각각 S1으로 셈', () => {
    expect(hitsOf('본 보고서는 발생 원인을 분석하고 그 영향을 검토하는 것을 목적으로 한다.')).toEqual([
      ['A-39', 'S1', 6],
      ['A-39', 'S1', 6],
    ]);
  });

  it('두 번 걸리면 두 번 다 S1으로 셈', () => {
    expect(hitsOf('본 연구는 자료를 수집하였다. 본 연구는 그 결과를 분석하였다.')).toEqual([
      ['A-39', 'S1', 6],
      ['A-39', 'S1', 6],
    ]);
  });
});
