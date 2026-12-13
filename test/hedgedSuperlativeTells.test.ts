import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_PROSE, HUMAN_MAIL_PROSE, HUMAN_BLOG_PROSE } from './qualityCorpus';
import { LATEST_HUMAN_PROSE } from './latestAiProse';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';
import { HEDGED_SUPERLATIVE_AI_PROSE, HEDGED_SUPERLATIVE_HUMAN_PROSE } from './hedgedSuperlativeCorpus';

const d2Hits = (text: string) =>
  analyze(text, '일반')
    .spans.filter((span) => span.ruleId === 'D-2')
    .map((span) => span.text);

describe('완곡한 최고급과 권위 호소', () => {
  it('겨냥한 AI 글은 모두 D-2로 짚는다', () => {
    const missed = HEDGED_SUPERLATIVE_AI_PROSE.filter((text) => d2Hits(text).length === 0);
    expect(missed).toEqual([]);
  });

  it('근거가 붙은 사람 글은 D-2로 짚지 않는다', () => {
    for (const text of HEDGED_SUPERLATIVE_HUMAN_PROSE) expect(d2Hits(text), text).toEqual([]);
  });

  it('기존 사람 글 표본에서 새 갈래가 D-2로 걸리지 않는다', () => {
    const humans = [
      ...HUMAN_PROSE,
      ...HUMAN_MAIL_PROSE,
      ...HUMAN_BLOG_PROSE,
      ...LATEST_HUMAN_PROSE,
      ...REALISTIC_HUMAN_PROSE,
      ...POLITE_HUMAN_PROSE,
    ];
    for (const text of humans) expect(d2Hits(text), text).toEqual([]);
  });

  it('"가장 흔한 것 중 하나" 같은 사실 서술은 최고급으로 보지 않는다', () => {
    expect(d2Hits('가장 흔한 처방 중 하나이다.')).toEqual([]);
    expect(d2Hits('가장 빠른 길이다.')).toEqual([]);
    expect(d2Hits('가장 효과적인 방법 중 하나입니다.')).toEqual(['가장 효과적인 방법 중 하나']);
  });

  it('지난 일을 적은 최고급·주목받기는 짚지 않는다', () => {
    expect(d2Hits('가장 좋은 추억 중 하나였다.')).toEqual([]);
    expect(d2Hits('전문가들 사이에서 주목받았다.')).toEqual([]);
    expect(d2Hits('많은 전문가가 추천했던 방식이다.')).toEqual([]);
  });

  it('이름난 사람이 추천했다는 서술은 권위 호소로 보지 않는다', () => {
    expect(d2Hits('김 대표는 이 방식을 추천한다고 말했다.')).toEqual([]);
    expect(d2Hits('많은 전문가가 추천하는 방식입니다.')).toEqual(['전문가가 추천하는']);
  });
});
