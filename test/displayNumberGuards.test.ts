import { describe, expect, it } from 'vitest';
import { describeSentenceNumbers, sentenceRangeOf } from '../src/engine/sentenceRange';
import { analyze } from '../src/engine/pipeline';
import { paginate } from '../src/history/paginate';
import { hasDigestItems, hitDigest } from '../src/prompt/hitDigest';

const brokenNumbers = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -3, 0, 1.5, 2.9, '3', null, undefined];

describe('문장 번호 표기의 깨진 값', () => {
  it('숫자가 아닌 값과 유한하지 않은 값은 문장 번호로 세지 않는다', () => {
    expect(describeSentenceNumbers(brokenNumbers as never)).toBe('1~2번째');
    expect(sentenceRangeOf(brokenNumbers as never)).toEqual({ first: 1, last: 2 });
  });

  it('쓸 수 있는 번호가 하나도 없으면 범위도 표기도 없다', () => {
    expect(sentenceRangeOf([Number.NaN, Number.POSITIVE_INFINITY, -1, 0] as never)).toBeUndefined();
    expect(describeSentenceNumbers([Number.NaN] as never)).toBe('');
  });

  it('배열이 아닌 값을 넣어도 예외 없이 빈 표기를 준다', () => {
    expect(sentenceRangeOf(null as never)).toBeUndefined();
    expect(describeSentenceNumbers(undefined as never)).toBe('');
    expect(describeSentenceNumbers('1~3' as never)).toBe('');
  });

  it('정상 번호의 표기는 그대로 둔다', () => {
    expect(describeSentenceNumbers([2, 3, 4, 6])).toBe('2~4, 6번째');
    expect(sentenceRangeOf([7, 2, 5])).toEqual({ first: 2, last: 7 });
  });
});

describe('쪽 나누기의 깨진 목록', () => {
  it('배열이 아닌 목록은 빈 목록으로 나눈다', () => {
    for (const items of [null, undefined, '기록-1', 7, {}]) {
      expect(paginate(items as never, 2)).toEqual({ items: [], page: 1, pageCount: 1, total: 0 });
    }
  });

  it('정상 목록은 그대로 나눈다', () => {
    expect(paginate(['가', '나', '다'], 1, 2)).toEqual({ items: ['가', '나'], page: 1, pageCount: 2, total: 3 });
  });
});

describe('걸린 항목 복사문의 깨진 결과', () => {
  it('결과가 없거나 문서를 읽을 수 없으면 빈 안내만 준다', () => {
    expect(hitDigest(null as never)).toBe('걸린 항목이 없습니다.');
    expect(hasDigestItems(null as never)).toBe(false);
    const noDoc = { ...analyze('오늘은 비가 온다.'), doc: undefined };
    expect(hitDigest(noDoc as never)).toBe('걸린 항목이 없습니다.');
    expect(hasDigestItems(noDoc as never)).toBe(false);
  });

  it('걸린 곳과 경고가 배열이 아니면 빈 목록으로 본다', () => {
    const result = analyze('오늘은 비가 온다.');
    const broken = { ...result, spans: null, warnings: null };
    expect(hitDigest(broken as never)).toBe(
      `AI 티 검사: ${result.score.per100}점/100자 · 등급 ${result.score.grade} · 걸린 곳 0개\n\n걸린 항목이 없습니다.`,
    );
    expect(hasDigestItems(broken as never)).toBe(false);
  });

  it('점수가 깨졌으면 0점과 낮은 등급으로 적고 NaN을 남기지 않는다', () => {
    const result = analyze('오늘은 비가 온다.');
    const broken = { ...result, score: { total: Number.NaN, per100: Number.POSITIVE_INFINITY, grade: '엉망' } };
    const digest = hitDigest(broken as never);
    expect(digest.split('\n')[0]).toBe('AI 티 검사: 0점/100자 · 등급 낮음 · 걸린 곳 0개');
    expect(digest).not.toContain('NaN');
    expect(digest).not.toContain('Infinity');
    expect(digest).not.toContain('undefined');
  });

  it('무시 집합과 옵션이 깨져도 복사문을 만든다', () => {
    const result = analyze('결론적으로 좋다.');
    const digest = hitDigest(result, null as never, null as never);
    expect(digest).toContain('결론적으로');
    expect(hasDigestItems(result, null as never)).toBe(true);
  });

  it('이름이나 본문이 없는 경고는 복사문에 넣지 않는다', () => {
    const result = analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.');
    const broken = {
      ...result,
      warnings: [...result.warnings, { id: 7, name: null, message: undefined }, null],
    };
    const digest = hitDigest(broken as never);
    expect(digest).toContain('문서 경고');
    expect(digest).not.toContain('undefined');
    expect(digest).not.toContain('null');
  });

  it('정상 결과의 복사문은 그대로 둔다', () => {
    const result = analyze('결론적으로 좋다.');
    const digest = hitDigest(result);
    expect(digest.split('\n')[0]).toBe(
      `AI 티 검사: ${result.score.per100}점/100자 · 등급 ${result.score.grade} · 걸린 곳 ${result.spans.length}개`,
    );
    expect(digest).toContain('"결론적으로"');
  });
});
