import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const spansOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre).spans.filter((span) => span.ruleId === ruleId);

const STUDY_PURPOSE = '본 연구는 자료를 모으는 방법을 제안한다. 본 연구는 결과를 정리한다.';
const COMPLETION_PRAISE = '이 도구는 높은 완성도로 구현됐고 큰 호평을 받았다.';

describe('마무리 상투구의 무게', () => {
  it('논문의 본 연구는 자기지시를 무거운 등급으로 셈', () => {
    const spans = spansOf(STUDY_PURPOSE, '논문', 'A-39');
    expect(spans).toHaveLength(2);
    expect(spans.map((span) => span.severity)).toEqual(['S1', 'S1']);
    expect(spans.map((span) => span.weight)).toEqual([3, 3]);
  });

  it('높은 완성도 호평을 무거운 등급으로 셈', () => {
    const spans = spansOf(COMPLETION_PRAISE, '일반', 'A-40');
    expect(spans).toHaveLength(2);
    expect(spans.map((span) => span.severity)).toEqual(['S1', 'S1']);
    expect(spans.map((span) => span.weight)).toEqual([3, 3]);
  });

  it('본 연구는 자기지시는 일반 글에서는 여전히 짚지 않음', () => {
    expect(spansOf(STUDY_PURPOSE, '일반', 'A-39')).toHaveLength(0);
    expect(spansOf(STUDY_PURPOSE, '보고서', 'A-39')).toHaveLength(0);
  });

  it('수치를 붙인 완성도 평가는 여전히 짚지 않음', () => {
    expect(spansOf('설문 응답자의 82%가 완성도를 높게 평가했다.', '일반', 'A-40')).toHaveLength(0);
  });

  it('같은 파일의 다른 마무리는 종전 무게를 유지함', () => {
    const spans = spansOf('이 제안은 주목할 만한 진전이며 단순한 모방에 그치지 않는다.', '일반', 'A-28');
    expect(spans.map((span) => span.severity)).toEqual(['S2']);
    expect(spans.map((span) => span.weight)).toEqual([2]);
  });
});
