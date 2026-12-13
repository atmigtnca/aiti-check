import { describe, expect, it } from 'vitest';
import type { Span } from '../src/engine/types';
import type { TopHit } from '../src/history/checkModel';
import { detailHits, hitCountNotice, ruleGroups, type SentenceSpans } from '../src/history/detailHits';

function spanAt(start: number, text: string): Span {
  return {
    start,
    end: start + text.length,
    ruleId: 'A-1',
    source: 'pattern',
    name: '이중 수식',
    text,
    severity: 'S2',
    weight: 2,
    prescription: '수식 하나만 남긴다.',
  };
}

function sentencesOf(...groups: Span[][]): SentenceSpans[] {
  return groups.map((spans, index) => ({ index: index + 1, spans: () => spans }));
}

const storedHits: TopHit[] = [
  { ruleId: 'A-1', label: '이중 수식', sentence: 2 },
  { ruleId: 'B-1', label: '중복 접속', sentence: 3 },
];

describe('기록 상세의 걸린 항목', () => {
  it('지금 규칙의 걸린 곳을 문장 번호와 처방까지 순서대로 모은다', () => {
    const first = spanAt(0, '매우');
    const second = spanAt(10, '또한');
    const third = spanAt(20, '상당히');
    const hits = detailHits({ hitCount: 3, topHits: storedHits }, sentencesOf([first], [second, third]));
    expect(hits.source).toBe('current');
    expect(hits.currentCount).toBe(3);
    expect(hits.storedCount).toBe(3);
    expect(hits.hits.map((hit) => hit.sentence)).toEqual([1, 2, 2]);
    expect(hits.hits.map((hit) => ('span' in hit ? hit.span.prescription : ''))).toEqual([
      '수식 하나만 남긴다.',
      '수식 하나만 남긴다.',
      '수식 하나만 남긴다.',
    ]);
    expect(hitCountNotice(hits)).toBe('지금 규칙으로 3곳이 걸렸습니다.');
  });

  it('지금 규칙으로 걸리는 곳이 없으면 저장 당시 목록을 감추지 않는다', () => {
    const hits = detailHits({ hitCount: 3, topHits: storedHits }, sentencesOf([], []));
    expect(hits.source).toBe('stored');
    expect(hits.currentCount).toBe(0);
    expect(hits.hits).toEqual(storedHits);
    expect(hitCountNotice(hits)).toBe(
      '저장할 때 3곳이 걸렸고 지금 규칙으로는 걸리는 곳이 없습니다. 저장 당시 목록을 보여 줍니다. 저장 당시 상위 2곳만 남겼습니다.',
    );
  });

  it('저장 당시 목록이 모두 남았으면 절단을 알리지 않는다', () => {
    const hits = detailHits({ hitCount: 2, topHits: storedHits }, sentencesOf([], []));
    expect(hits.source).toBe('stored');
    expect(hitCountNotice(hits)).toBe(
      '저장할 때 2곳이 걸렸고 지금 규칙으로는 걸리는 곳이 없습니다. 저장 당시 목록을 보여 줍니다.',
    );
  });

  it('저장할 때 걸린 곳이 상위 목록보다 많으면 몇 곳만 남겼는지 알린다', () => {
    const topHits: TopHit[] = Array.from({ length: 10 }, (_, index) => ({
      ruleId: `A-${index + 1}`,
      label: '이중 수식',
      sentence: index + 1,
    }));
    const hits = detailHits({ hitCount: 56, topHits }, sentencesOf([], []));
    expect(hits.source).toBe('stored');
    expect(hits.hits).toHaveLength(10);
    expect(hitCountNotice(hits)).toContain('저장할 때 56곳');
    expect(hitCountNotice(hits)).toContain('저장 당시 상위 10곳만 남겼습니다.');
  });

  it('저장 당시와 지금 수효가 다르면 두 수를 함께 알린다', () => {
    const hits = detailHits({ hitCount: 1, topHits: storedHits }, sentencesOf([spanAt(0, '매우')], [spanAt(9, '또한')]));
    expect(hits.source).toBe('current');
    expect(hitCountNotice(hits)).toBe('저장할 때는 1곳, 지금 규칙으로는 2곳입니다. 규칙이 바뀌었을 수 있습니다.');
  });

  it('저장 당시 상위 항목이 비어 있어도 저장 수효를 잃지 않는다', () => {
    const hits = detailHits({ hitCount: 3, topHits: [] }, sentencesOf());
    expect(hits.source).toBe('current');
    expect(hits.hits).toEqual([]);
    expect(hitCountNotice(hits)).toBe('저장할 때는 3곳, 지금 규칙으로는 0곳입니다. 규칙이 바뀌었을 수 있습니다.');
  });

  it('처음부터 걸린 곳이 없던 기록은 0곳이라고만 알린다', () => {
    const hits = detailHits({ hitCount: 0, topHits: [] }, sentencesOf([], []));
    expect(hitCountNotice(hits)).toBe('지금 규칙으로 0곳이 걸렸습니다.');
  });
});

describe('기록 상세의 규칙별 묶음', () => {
  const span = (start: number, ruleId: string, name: string): Span => ({
    ...spanAt(start, '매우'),
    ruleId,
    name,
  });

  it('같은 규칙을 한 줄로 묶어 횟수와 첫 지적을 남긴다', () => {
    const first = span(0, 'A-1', '이중 수식');
    const second = span(10, 'B-1', '중복 접속');
    const third = span(20, 'A-1', '이중 수식');
    const fourth = span(30, 'A-1', '이중 수식');
    const hits = detailHits({ hitCount: 4, topHits: [] }, sentencesOf([first], [second, third], [fourth]));
    const groups = ruleGroups(hits.source === 'current' ? hits.hits : []);
    expect(groups.map((group) => [group.ruleId, group.count])).toEqual([
      ['A-1', 3],
      ['B-1', 1],
    ]);
    expect(groups[0].first.sentence).toBe(1);
    expect(groups[0].first.span.start).toBe(0);
    expect(groups[0].name).toBe('이중 수식');
  });

  it('횟수가 같으면 먼저 나온 지적의 규칙을 앞세운다', () => {
    const hits = detailHits(
      { hitCount: 2, topHits: [] },
      sentencesOf([span(20, 'D-1', '결산'), span(0, 'C-1', '열거')]),
    );
    const groups = ruleGroups(hits.source === 'current' ? hits.hits : []);
    expect(groups.map((group) => group.ruleId)).toEqual(['C-1', 'D-1']);
  });

  it('걸린 곳이 없으면 묶음도 없다', () => {
    expect(ruleGroups([])).toEqual([]);
  });
});
