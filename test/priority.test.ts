import { describe, expect, it } from 'vitest';
import { prioritySentences } from '../src/engine/priority';
import { analyze } from '../src/engine/pipeline';
import { spanKey } from '../src/prompt/promptBuilder';

const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

describe('먼저 고칠 문장', () => {
  it('문장별 가중치를 합해 무거운 순서로, 같으면 앞 문장부터 알려 준다', () => {
    const result = analyze(TEXT, '일반');
    const priorities = prioritySentences(result);
    expect(priorities.length).toBeGreaterThan(1);
    expect(priorities.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < priorities.length; i++) {
      const prev = priorities[i - 1];
      const cur = priorities[i];
      expect(prev.weight > cur.weight || (prev.weight === cur.weight && prev.number < cur.number)).toBe(true);
    }
    const total = result.doc.sentences().flatMap((sentence) => sentence.spans().map((span) => span.weight));
    expect(priorities.reduce((n, sentence) => n + sentence.weight, 0)).toBeGreaterThan(0);
    expect(priorities.reduce((n, sentence) => n + sentence.weight, 0)).toBeLessThanOrEqual(total.reduce((a, b) => a + b, 0));
  });

  it('걸린 규칙 이름을 문장마다 한 번씩만 적는다', () => {
    const result = analyze(TEXT, '일반');
    for (const sentence of prioritySentences(result)) {
      expect(new Set(sentence.rules).size).toBe(sentence.rules.length);
      expect(sentence.rules.length).toBeGreaterThan(0);
    }
    const first = result.doc.sentences()[0];
    const priorities = prioritySentences(result);
    const target = priorities.find((sentence) => sentence.number === first.index);
    if (target) expect(target.rules).toEqual([...new Set(first.spans().map((span) => span.ruleId))]);
  });

  it('문장마다 그 문장 원문과 걸린 곳 수를 그대로 들고 있다', () => {
    const result = analyze(TEXT, '일반');
    const texts = new Map(result.doc.sentences().map((sentence) => [sentence.index, sentence.text]));
    for (const sentence of prioritySentences(result)) expect(sentence.text).toBe(texts.get(sentence.number));
    const first = prioritySentences(result).find((sentence) => sentence.number === 1)!;
    expect(first.hits).toBe(result.doc.sentences()[0].spans().length);
    const oneIgnored = prioritySentences(result, new Set([spanKey(result.doc.sentences()[0].spans()[0])]));
    expect(oneIgnored.find((sentence) => sentence.number === 1)?.hits).toBe(first.hits - 1);
  });

  it('무시한 항목은 가중치와 규칙에서 빠진다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    const ignored = new Set([spanKey(result.spans[0])]);
    expect(prioritySentences(result, ignored)).toEqual([]);
    expect(prioritySentences(result)).toHaveLength(1);
  });

  it('걸린 곳이 없으면 빈 목록이고 개수 제한을 지킨다', () => {
    expect(prioritySentences(analyze('오늘은 비가 온다.', '일반'))).toEqual([]);
    const result = analyze(TEXT, '일반');
    expect(prioritySentences(result, new Set(), 1)).toHaveLength(1);
  });
});
