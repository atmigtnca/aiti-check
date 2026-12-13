import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { hasRecordFilter, narrowChecks } from '../src/history/recordFilters';

const base: Omit<CheckSummary, 'id' | 'title' | 'genre' | 'grade'> = {
  memo: '',
  score: 50,
  hitCount: 3,
  topHits: [],
  archived: false,
  createdAt: 1_700_000_000_000,
};

function record(id: string, title: string, genre: CheckSummary['genre'], grade: CheckSummary['grade'], memo = ''): CheckSummary {
  return { ...base, id, title, genre, grade, memo };
}

const records = [
  record('1', '보고서 초안', '보고서', '높음'),
  record('2', '논문 초안', '논문', '보통'),
  record('3', '보고서 고침', '보고서', '낮음', '검토 필요'),
  record('4', '메일', '메일', '높음'),
];

describe('기록 장르·등급 거르기', () => {
  it('장르로 거르고 전체는 모두 남긴다', () => {
    expect(narrowChecks(records, '', '보고서', '전체').map((entry) => entry.id)).toEqual(['1', '3']);
    expect(narrowChecks(records, '', '전체', '전체')).toHaveLength(4);
  });

  it('등급으로 거른다', () => {
    expect(narrowChecks(records, '', '전체', '높음').map((entry) => entry.id)).toEqual(['1', '4']);
    expect(narrowChecks(records, '', '전체', '낮음').map((entry) => entry.id)).toEqual(['3']);
  });

  it('찾는 말, 장르, 등급을 함께 적용한다', () => {
    expect(narrowChecks(records, '초안', '보고서', '높음').map((entry) => entry.id)).toEqual(['1']);
    expect(narrowChecks(records, '검토', '전체', '낮음').map((entry) => entry.id)).toEqual(['3']);
    expect(narrowChecks(records, '검토', '논문', '전체')).toHaveLength(0);
  });

  it('원래 배열을 바꾸지 않고 빈 목록도 다룬다', () => {
    const before = records.map((entry) => entry.id);
    narrowChecks(records, '', '보고서', '높음');
    expect(records.map((entry) => entry.id)).toEqual(before);
    expect(narrowChecks([], '', '보고서', '보통')).toEqual([]);
  });

  it('조건이 걸렸는지 판단한다', () => {
    expect(hasRecordFilter('', '전체', '전체')).toBe(false);
    expect(hasRecordFilter('  ', '전체', '전체')).toBe(false);
    expect(hasRecordFilter('초안', '전체', '전체')).toBe(true);
    expect(hasRecordFilter('', '메일', '전체')).toBe(true);
    expect(hasRecordFilter('', '전체', '낮음')).toBe(true);
  });

  it('없는 장르나 등급의 조건은 전체로 보고 걸린 조건으로 세지 않는다', () => {
    expect(narrowChecks(records, '', '없는장르' as unknown as '전체', '전체')).toHaveLength(4);
    expect(narrowChecks(records, '', '전체', '없는등급' as unknown as '전체')).toHaveLength(4);
    expect(hasRecordFilter('', '없는장르' as unknown as '전체', '전체')).toBe(false);
    expect(hasRecordFilter('', '전체', '없는등급' as unknown as '전체')).toBe(false);
  });

  it('찾는 말이 문자열이 아니면 조건 없이 거르고 조건이 걸린 것으로 세지 않는다', () => {
    expect(narrowChecks(records, null as unknown as string, '보고서', '전체').map((entry) => entry.id)).toEqual(['1', '3']);
    expect(hasRecordFilter(null as unknown as string, '전체', '전체')).toBe(false);
  });
});
