import { describe, expect, it } from 'vitest';
import { LexiconDetector } from '../src/engine/detectors/lexiconDetector';
import { RuleDetector } from '../src/engine/detectors/ruleDetector';
import type { DetectContext } from '../src/engine/detectors/detector';
import { genreKit } from '../src/engine/genre';
import { analyze } from '../src/engine/pipeline';
import type { Rule } from '../src/engine/types';

const TEXT = '아주 좋은 글입니다. 아주 멋집니다.';

function rule(id: string, find: Rule['find']): Rule {
  return {
    id,
    source: 'custom',
    name: id,
    severity: 'S2',
    prescription: { 일반: '지운다' },
    skipGenres: [],
    restore: false,
    find,
  };
}

const good = rule('U-good', (text) => {
  const at = text.indexOf('아주');
  return at < 0 ? [] : [{ start: at, end: at + 2 }];
});

function context(): DetectContext {
  const kit = genreKit('일반');
  return {
    doc: analyze(TEXT).doc,
    genre: '일반',
    selector: kit.createPrescriptionSelector(),
    thresholds: kit.createThresholds(),
  };
}

describe('사용자 규칙 탐지기의 깨진 규칙', () => {
  it('던지는 규칙이 있어도 다른 규칙의 걸린 곳은 남는다', () => {
    const broken = rule('U-throw', () => {
      throw new Error('규칙이 던짐');
    });
    const result = analyze(TEXT, '일반', [], [broken, good]);
    expect(result.spans.map((span) => span.ruleId)).toEqual(['U-good']);
    expect(result.spans[0].text).toBe('아주');
  });

  it('배열이 아닌 반환을 돌려주는 규칙은 걸린 곳 없이 건너뛴다', () => {
    for (const found of [null, undefined, '아주', 7, {}]) {
      const broken = rule('U-broken', () => found as never);
      const result = analyze(TEXT, '일반', [], [broken, good]);
      expect(result.spans.map((span) => span.ruleId)).toEqual(['U-good']);
    }
  });

  it('찾기 함수가 없거나 규칙 자체가 없어도 건너뛴다', () => {
    const noFind = { ...good, id: 'U-nofind', find: undefined } as never;
    expect(new RuleDetector([noFind, good]).detect(context()).spans.map((span) => span.ruleId)).toEqual(['U-good']);
    expect(new RuleDetector([null as never, good]).detect(context()).spans.map((span) => span.ruleId)).toEqual(['U-good']);
    expect(new RuleDetector(undefined as never).detect(context()).spans).toEqual([]);
  });

  it('찾기 함수를 읽을 때 던지는 규칙은 건너뛰고 검사는 이어진다', () => {
    const evil = { id: 'U-evil', source: 'custom', name: 'U-evil', prescription: { 일반: '지운다' }, skipGenres: [], restore: false } as unknown as Rule;
    Object.defineProperty(evil, 'find', {
      get() {
        throw new Error('읽기 실패');
      },
    });
    const result = analyze(TEXT, '일반', [], [evil, good]);
    expect(result.spans.map((span) => span.ruleId)).toEqual(['U-good']);
  });
});

describe('사용자 규칙 탐지기의 깨진 일치', () => {
  it('쓸 수 없는 일치는 버리고 소수 경계는 내림한 뒤 남는다', () => {
    const broken = rule('U-range', () =>
      [
        { start: Number.NaN, end: 5 },
        { start: Number.POSITIVE_INFINITY, end: 5 },
        { start: 5, end: 2 },
        { start: -1, end: 3 },
        { start: 0, end: 99999 },
        { start: 1, end: 1 },
        null,
        { start: '0', end: '2' },
        { start: 0.5, end: 2.7 },
        { start: 3, end: 5 },
      ] as never,
    );
    const result = analyze(TEXT, '일반', [], [broken]);
    expect(result.spans.map((span) => [span.ruleId, span.start, span.end, span.text])).toEqual([
      ['U-range', 0, 2, '아주'],
      ['U-range', 3, 5, '좋은'],
    ]);
  });

  it('일치의 경계를 읽을 때 던지는 항목 하나가 다른 일치를 막지 않는다', () => {
    const evilMatch = {} as { start: number; end: number };
    Object.defineProperty(evilMatch, 'start', {
      get() {
        throw new Error('경계 읽기 실패');
      },
    });
    const broken = rule('U-evilmatch', () => [evilMatch, { start: 3, end: 5 }] as never);
    const result = analyze(TEXT, '일반', [], [broken, good]);
    expect(result.spans.map((span) => span.ruleId)).toEqual(['U-good', 'U-evilmatch']);
  });

  it('정상 규칙의 걸린 곳은 그대로 남는다', () => {
    const result = analyze(TEXT, '일반', [], [good]);
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].ruleId).toBe('U-good');
    expect(result.spans[0].start).toBe(0);
    expect(result.spans[0].end).toBe(2);
  });
});

describe('어휘 탐지기의 깨진 규칙', () => {
  const lexiconGood: Rule = { ...good, id: 'L-good', source: 'lexicon', tier: 'change' };

  it('던지는 어휘 규칙이 있어도 다른 어휘 규칙은 남는다', () => {
    const broken = rule('L-throw', () => {
      throw new Error('규칙이 던짐');
    });
    const spans = new LexiconDetector([broken, lexiconGood]).detect(context()).spans;
    expect(spans.map((span) => span.ruleId)).toEqual(['L-good']);
  });

  it('배열이 아닌 반환과 쓸 수 없는 일치는 어휘 규칙에서도 버린다', () => {
    const nullReturn = { ...lexiconGood, id: 'L-null', find: () => null as never };
    const nullMatch = { ...lexiconGood, id: 'L-match', find: () => [null, { start: 0, end: 99999 }] as never };
    const spans = new LexiconDetector([nullReturn, nullMatch, lexiconGood]).detect(context()).spans;
    expect(spans.map((span) => span.ruleId)).toEqual(['L-good']);
  });

  it('규칙 번호를 읽을 때 던지는 어휘 규칙은 건너뛰고 다른 규칙은 남는다', () => {
    const evil = { ...lexiconGood, find: good.find } as Rule;
    Object.defineProperty(evil, 'id', {
      get() {
        throw new Error('번호 읽기 실패');
      },
    });
    const spans = new LexiconDetector([evil, lexiconGood]).detect(context()).spans;
    expect(spans.map((span) => span.ruleId)).toEqual(['L-good']);
  });

  it('규칙 목록이 배열이 아니면 빈 결과를 준다', () => {
    expect(new LexiconDetector(null as never).detect(context()).spans).toEqual([]);
    expect(new RuleDetector('규칙' as never).detect(context()).spans).toEqual([]);
  });
});
