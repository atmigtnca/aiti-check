import { describe, expect, it } from 'vitest';
import { genreKit } from '../../src/engine/genre';
import { analyze, buildChain, defaultDetectors } from '../../src/engine/pipeline';
import type { Detector } from '../../src/engine/detectors/detector';
import type { Span } from '../../src/engine/types';

function fakeSpan(ruleId: string): Span {
  return {
    ruleId,
    source: 'lexicon',
    name: '가짜 탐지기',
    start: 0,
    end: 3,
    text: '가나다',
    weight: 1,
    prescription: '',
  };
}

function fixedDetector(ruleId: string): Detector {
  return {
    name: `fake-${ruleId}`,
    detect: () => ({ spans: [fakeSpan(ruleId)], warnings: [] }),
  };
}

describe('Strategy 탐지기 교체', () => {
  it('가짜 탐지기를 넣으면 그 탐지기의 결과만 나온다', () => {
    const result = analyze('가나다.', '일반', [fixedDetector('FAKE-A')]);
    expect(result.spans.map((span) => span.ruleId)).toEqual(['FAKE-A']);
  });

  it('탐지기를 바꿔 끼우면 같은 글의 결과가 바뀐다', () => {
    const first = analyze('가나다.', '일반', [fixedDetector('FAKE-A')]);
    const second = analyze('가나다.', '일반', [fixedDetector('FAKE-B')]);
    expect(first.spans.map((span) => span.ruleId)).toEqual(['FAKE-A']);
    expect(second.spans.map((span) => span.ruleId)).toEqual(['FAKE-B']);
  });

  it('기본 탐지기 목록은 모두 Detector 계약을 갖는다', () => {
    const detectors = defaultDetectors();
    expect(detectors.length).toBeGreaterThanOrEqual(3);
    expect(detectors.every((detector) => typeof detector.name === 'string' && typeof detector.detect === 'function')).toBe(true);
  });

  it('buildChain에 가짜 탐지기를 넘기면 사슬이 그 탐지기의 결과를 쓴다', () => {
    const result = buildChain([fixedDetector('FAKE-C')]).handle({
      input: '가나다.',
      kit: genreKit('일반'),
      rules: new Map(),
      spans: [],
      warnings: [],
    });
    expect(result.spans?.map((span) => span.ruleId)).toEqual(['FAKE-C']);
  });
});
