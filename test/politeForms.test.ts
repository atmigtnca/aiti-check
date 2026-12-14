import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { foldPoliteEndings } from '../src/engine/rules/politeFold';
import { POLITE_AI_PROSE, POLITE_HUMAN_PROSE } from './politeCorpus';

const POLITE_CASES: readonly (readonly [string, string])[] = [
  ['꾸준히 하는 것이 중요합니다.', 'E-2'],
  ['점검을 공유하는 것이 필요합니다.', 'E-2'],
  ['이 방법이 효과적입니다.', 'E-1'],
  ['접근이 필요합니다.', 'E-3'],
  ['대책이 필요합니다.', 'E-3'],
  ['목표를 세우는 것이 필수적입니다.', 'E-2'],
  ['결론적으로 투자가 필요합니다.', 'E-3'],
  ['라고 할 수 있습니다.', 'D-1'],
  ['이 정책은 성과가 분명합니다.', 'A-22'],
];

const HAEO_CASES: readonly (readonly [string, string])[] = [
  ['꾸준히 하는 것이 중요해요.', 'E-2'],
  ['이 방법이 효과적이에요.', 'E-1'],
  ['접근이 필요해요.', 'E-3'],
  ['이 정책은 성과가 분명해요.', 'A-22'],
  ['꾸준히 하는 것이 중요하겠습니다.', 'E-2'],
  ['이 방법이 효과적일 겁니다.', 'E-1'],
];

const NEYO_CASES: readonly (readonly [string, string])[] = [
  ['이 방법이 효과적이네요.', 'E-1'],
  ['이 방법이 효과적이죠.', 'E-1'],
  ['이 정책은 성과가 분명하네요.', 'A-22'],
  ['이 정책은 성과가 분명하죠.', 'A-22'],
  ['접근이 필요하네요.', 'E-3'],
  ['효과가 큽니다.', 'E-1'],
];

const NEYO_HUMAN_PROSE: readonly string[] = [
  '맛있네요. 분위기도 좋죠.',
  '밥을 먹었죠. 책을 읽었네요.',
  '제가 갔어요. 비가 왔네요.',
];

const HAEO_HUMAN_PROSE: readonly string[] = [
  '배송은 보통 이틀 걸려요. 제주와 도서 지역은 하루 더 걸려요. 주말에는 나가지 않아요.',
  '제가 갔어요. 비가 왔어요. 밥을 먹었어요.',
  '책이에요. 연필이에요. 지우개도 있어요.',
];

describe('합니다체 활용형 검사', () => {
  it('합니다체로 쓴 AI 문장을 같은 규칙으로 짚는다', () => {
    for (const [text, ruleId] of POLITE_CASES) {
      const ids = analyze(text, '보고서').spans.map((span) => span.ruleId);
      expect(ids, text).toContain(ruleId);
    }
  });

  it('접힌 활용형이 잘리지 않은 낱말을 가리킨다', () => {
    const text = '꾸준히 하는 것이 중요합니다.';
    const span = analyze(text).spans.find((candidate) => candidate.ruleId === 'E-2');
    expect(span?.text).toBe('것이 중요합니다');
    expect(text.slice(span!.start, span!.end)).toBe('것이 중요합니다');
  });

  it('합니다체 지적마다 온전한 활용형으로 끝난다', () => {
    const clipped = POLITE_CASES.flatMap(([text]) => analyze(text).spans)
      .map((span) => span.text)
      .filter((text) => /[합입됩]$/.test(text));
    expect(clipped).toEqual([]);
  });

  it('원문과 접힌 글에서 같은 구간이 걸려도 한 번만 센다', () => {
    const text = '이룰 수 있습니다. 가질 수 있습니다. 줄 수 있습니다. 볼 수 있습니다.';
    const spans = analyze(text, '보고서').spans.filter((span) => span.ruleId === 'A-10');
    expect(spans).toHaveLength(4);
  });

  it('사람이 쓴 합니다체 문장에는 규칙이 걸리지 않는다', () => {
    const spans = POLITE_HUMAN_PROSE.flatMap((text) => analyze(text).spans);
    expect(spans.map((span) => `${span.ruleId}:${span.text}`)).toEqual([]);
  });

  it('합니다체 AI 표본에서 걸린 곳을 찾는 글이 늘어난다', () => {
    const caught = POLITE_AI_PROSE.filter((text) => analyze(text).spans.length > 0);
    expect(caught).toHaveLength(10);
  });

  it('접기 규칙은 합니다·됩니다·입니다·습니다만 바꾼다', () => {
    expect(foldPoliteEndings('중요합니다')).toBe('중요하다');
    expect(foldPoliteEndings('확정됩니다')).toBe('확정되다');
    expect(foldPoliteEndings('책입니다')).toBe('책이다');
    expect(foldPoliteEndings('좋습니다')).toBe('좋다');
    expect(foldPoliteEndings('아닙니다')).toBe('아니다');
    expect(foldPoliteEndings('합리적입니다')).toBe('합리적이다');
    expect(foldPoliteEndings('영수증과 연필')).toBe('영수증과 연필');
  });

  it('해요체로 쓴 AI 문장을 같은 규칙으로 짚는다', () => {
    for (const [text, ruleId] of HAEO_CASES) {
      const ids = analyze(text, '보고서').spans.map((span) => span.ruleId);
      expect(ids, text).toContain(ruleId);
    }
  });

  it('해요체 지적은 온전한 활용형을 가리키고 겠습니다형은 한 번만 센다', () => {
    const haeyo = analyze('꾸준히 하는 것이 중요해요.').spans.find((span) => span.ruleId === 'E-2');
    expect(haeyo?.text).toBe('것이 중요해요');
    const future = analyze('꾸준히 하는 것이 중요하겠습니다.').spans.filter((span) => span.ruleId === 'E-2');
    expect(future).toHaveLength(1);
    expect(future[0]?.text).toBe('것이 중요하겠습니다');
  });

  it('할 수 있어요가 네 번이면 가능형 남발로 짚는다', () => {
    const text = '시간을 줄일 수 있어요. 볼 수 있어요. 갈 수 있어요. 남을 수 있어요.';
    const spans = analyze(text, '보고서').spans.filter((span) => span.ruleId === 'A-10');
    expect(spans).toHaveLength(4);
    expect(spans[0]?.text).toBe('줄일 수 있어요');
  });

  it('사람이 쓴 해요체 문장에는 규칙이 걸리지 않는다', () => {
    const spans = HAEO_HUMAN_PROSE.flatMap((text) => analyze(text).spans);
    expect(spans.map((span) => `${span.ruleId}:${span.text}`)).toEqual([]);
  });

  it('네요와 죠로 끝나는 문장도 같은 규칙으로 짚는다', () => {
    for (const [text, ruleId] of NEYO_CASES) {
      const ids = analyze(text, '보고서').spans.map((span) => span.ruleId);
      expect(ids, text).toContain(ruleId);
    }
  });

  it('네요와 죠 지적은 온전한 종결형을 가리킨다', () => {
    const effective = analyze('이 방법이 효과적이네요.').spans.find((span) => span.ruleId === 'E-1');
    expect(effective?.text).toBe('효과적이네요');
    const contracted = analyze('효과가 큽니다.').spans.find((span) => span.ruleId === 'E-1');
    expect(contracted?.text).toBe('효과가 큽니다');
  });

  it('할 수 있네요와 있죠가 네 번이면 가능형 남발로 짚는다', () => {
    const text = '시간을 줄일 수 있네요. 볼 수 있죠. 갈 수 있네요. 남을 수 있죠.';
    const spans = analyze(text, '보고서').spans.filter((span) => span.ruleId === 'A-10');
    expect(spans).toHaveLength(4);
    expect(spans[0]?.text).toBe('줄일 수 있네요');
  });

  it('사람이 쓴 네요와 죠 문장에는 규칙이 걸리지 않는다', () => {
    const spans = NEYO_HUMAN_PROSE.flatMap((text) => analyze(text).spans);
    expect(spans.map((span) => `${span.ruleId}:${span.text}`)).toEqual([]);
  });

  it('접기 규칙은 네요와 죠 종결과 ㅂ니다 축약형도 바꾼다', () => {
    expect(foldPoliteEndings('중요하네요')).toBe('중요하다');
    expect(foldPoliteEndings('효과적이네요')).toBe('효과적이다');
    expect(foldPoliteEndings('할 수 있네요')).toBe('할 수 있다');
    expect(foldPoliteEndings('중요하죠')).toBe('중요하다');
    expect(foldPoliteEndings('할 수 있겠죠')).toBe('할 수 있다');
    expect(foldPoliteEndings('갑니다')).toBe('가다');
    expect(foldPoliteEndings('큽니다')).toBe('크다');
    expect(foldPoliteEndings('옵니다')).toBe('오다');
    expect(foldPoliteEndings('봅니다')).toBe('보다');
    expect(foldPoliteEndings('시사하는 바가 큽니다.')).toBe('시사하는 바가 크다.');
    expect(foldPoliteEndings('영수증과 연필입니다')).toBe('영수증과 연필이다');
  });

  it('접기 규칙은 해요체와 겠습니다형과 일 겁니다형도 바꾼다', () => {
    expect(foldPoliteEndings('중요해요')).toBe('중요하다');
    expect(foldPoliteEndings('효과적이에요')).toBe('효과적이다');
    expect(foldPoliteEndings('책이에요')).toBe('책이다');
    expect(foldPoliteEndings('확정돼요')).toBe('확정된다');
    expect(foldPoliteEndings('확정되네요')).toBe('확정된다');
    expect(foldPoliteEndings('확정되죠')).toBe('확정된다');
    expect(foldPoliteEndings('먹어요')).toBe('먹다');
    expect(foldPoliteEndings('좋아요')).toBe('좋다');
    expect(foldPoliteEndings('중요하겠습니다')).toBe('중요하다');
    expect(foldPoliteEndings('할 수 있겠습니다')).toBe('할 수 있다');
    expect(foldPoliteEndings('효과적일 겁니다')).toBe('효과적이다');
  });
});
