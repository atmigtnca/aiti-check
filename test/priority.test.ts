import { describe, expect, it } from 'vitest';
import { distinctSpans } from '../src/engine/overlaps';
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
    const all = prioritySentences(result, new Set(), Number.POSITIVE_INFINITY);
    for (const sentence of all) expect(sentence.text).toBe(texts.get(sentence.number));
    for (const sentence of all) {
      const node = result.doc.sentences().find((candidate) => candidate.index === sentence.number)!;
      expect(sentence.hits).toBe(distinctSpans(node.spans()).length);
      expect(sentence.weight).toBe(distinctSpans(node.spans()).reduce((total, span) => total + span.weight, 0));
    }
    const node = result.doc.sentences()[1];
    const [place] = distinctSpans(node.spans());
    const inside = node.spans().filter((span) => span.start < place.end && span.end > place.start);
    const kept = node.spans().filter((span) => !inside.includes(span));
    const reduced = prioritySentences(result, new Set(inside.map(spanKey)), Number.POSITIVE_INFINITY);
    expect(reduced.find((sentence) => sentence.number === node.index)?.hits).toBe(distinctSpans(kept).length);
  });

  it('같은 자리에 두 규칙이 걸려도 점수와 같은 무게로 센다', () => {
    const result = analyze('인공지능 기술은 우리 사회에 매우 중요한 영향을 미치고 있다.', '일반');
    const node = result.doc.sentences()[0];
    const [first] = prioritySentences(result);
    expect(node.spans().length).toBeGreaterThan(1);
    expect(first.weight).toBe(distinctSpans(node.spans()).reduce((total, span) => total + span.weight, 0));
    expect(first.weight).toBeLessThan(node.spans().reduce((total, span) => total + span.weight, 0));
    expect(first.hits).toBe(1);
    expect(first.items).toHaveLength(1);
    expect(first.rules).toHaveLength(node.spans().length);
  });

  it('무시한 항목은 가중치와 규칙에서 빠진다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    const ignored = new Set([spanKey(result.spans[0])]);
    expect(prioritySentences(result, ignored)).toEqual([]);
    expect(prioritySentences(result)).toHaveLength(1);
  });

  it('문장마다 무시한 지적 수를 들고 있다', () => {
    const result = analyze(TEXT, '일반');
    const target = result.spans.find((span) => span.text === '설계에 있어서');
    if (!target) throw new Error('표본에 "설계에 있어서" 지적이 없다');
    const priorities = prioritySentences(result, new Set([spanKey(target)]), Number.POSITIVE_INFINITY);
    expect(priorities.length).toBeGreaterThan(0);
    for (const item of priorities) {
      expect(item.ignoredCount).toBe(item.text.includes('설계에 있어서') ? 1 : 0);
    }
  });

  it('걸린 곳이 없으면 빈 목록이고 개수 제한을 지킨다', () => {
    expect(prioritySentences(analyze('오늘은 비가 온다.', '일반'))).toEqual([]);
    const result = analyze(TEXT, '일반');
    expect(prioritySentences(result, new Set(), 1)).toHaveLength(1);
  });

  it('개수 제한 없이 부르면 걸린 문장을 모두 무거운 순서로 돌려준다', () => {
    const long = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다. 품질에 있어 결정적이다. 일정에 있어 중요하다.';
    const result = analyze(long, '일반');
    const hitSentences = result.doc.sentences().filter((sentence) => sentence.spans().some((span) => span.weight > 0));
    expect(hitSentences).toHaveLength(5);
    expect(prioritySentences(result)).toHaveLength(3);
    const all = prioritySentences(result, new Set(), Number.POSITIVE_INFINITY);
    expect(all.map((sentence) => sentence.number).sort((a, b) => a - b)).toEqual(
      hitSentences.map((sentence) => sentence.index).sort((a, b) => a - b),
    );
    for (let i = 1; i < all.length; i++) {
      expect(all[i - 1].weight > all[i].weight || (all[i - 1].weight === all[i].weight && all[i - 1].number < all[i].number)).toBe(true);
    }
    expect(all.find((sentence) => sentence.number === 5)?.text).toBe('일정에 있어 중요하다.');
  });

  it('문장마다 걸린 표현과 규칙 이름과 처방을 들고 있다', () => {
    const result = analyze(TEXT, '일반');
    const spans = new Map(result.doc.sentences().map((sentence) => [sentence.index, distinctSpans(sentence.spans())]));
    for (const sentence of prioritySentences(result)) {
      const expected = spans.get(sentence.number) ?? [];
      expect(sentence.items).toHaveLength(expected.length);
      for (const [index, item] of sentence.items.entries()) {
        expect(item.expression).toBe(expected[index].text);
        expect(item.ruleId).toBe(expected[index].ruleId);
        expect(item.ruleName).toBe(expected[index].name);
        expect(item.prescription).toBe(expected[index].prescription);
      }
    }
  });

  it('무시한 지적은 그 문장의 고칠 곳에서도 뺀다', () => {
    const result = analyze('이 문제에 있어 결론적으로 중요하다.', '일반');
    const [first, second] = result.spans;
    const [kept] = prioritySentences(result);
    const [reduced] = prioritySentences(result, new Set([spanKey(first)]));
    expect(kept.items).toHaveLength(2);
    expect(reduced.items).toEqual([kept.items[1]]);
    expect(reduced.hits).toBe(1);
    expect(reduced.rules).not.toContain(first.ruleId);
    expect(reduced.rules).toContain(second.ruleId);
  });

  it('한 자리를 두 규칙이 짚으면 두 규칙 이름과 처방을 모두 들고 있다', () => {
    const result = analyze('이는 대표적인 사례라고 할 수 있습니다. 이 방식은 효과적이라고 할 수 있습니다.', '일반');
    const priorities = prioritySentences(result, new Set(), Number.POSITIVE_INFINITY);
    const overlapped = priorities.flatMap((sentence) => sentence.items).filter((item) => item.prescriptions.length > 1);
    expect(overlapped).toHaveLength(2);
    for (const item of overlapped) {
      expect(item.labels).toContain('D-1 결산·요약 상투구');
      expect(item.labels).toContain('WEB-078 ~라고 할 수 있습니다·~로 볼 수 있습니다');
      expect(item.prescriptions).toContain('결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다.');
      expect(item.prescriptions).toContain(
        "삭제: 형식적 꼬리만 떼어 '~이다'로 끝낸다. 판단 유보가 담긴 완곡은 그대로 둔다.",
      );
    }
  });
});
