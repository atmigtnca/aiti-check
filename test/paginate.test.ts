import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, paginate } from '../src/history/paginate';

const records = Array.from({ length: 25 }, (_, index) => `기록-${index + 1}`);

describe('기록 쪽 나누기', () => {
  it('한 쪽에 10건씩 담고 마지막 쪽은 남은 만큼만 담는다', () => {
    const first = paginate(records, 1);
    expect(first.items).toHaveLength(PAGE_SIZE);
    expect(first.items[0]).toBe('기록-1');
    expect(first.pageCount).toBe(3);
    expect(first.total).toBe(25);
    const last = paginate(records, 3);
    expect(last.items).toHaveLength(5);
    expect(last.items[0]).toBe('기록-21');
  });

  it('쪽 번호가 0이나 음수면 첫 쪽, 넘치면 마지막 쪽으로 당긴다', () => {
    expect(paginate(records, 0).page).toBe(1);
    expect(paginate(records, -4).page).toBe(1);
    expect(paginate(records, 99).page).toBe(3);
    expect(paginate(records, 2.7).items[0]).toBe('기록-11');
  });

  it('빈 목록도 한 쪽으로 보고 빈 배열을 준다', () => {
    expect(paginate([], 4)).toEqual({ items: [], page: 1, pageCount: 1, total: 0 });
  });

  it('쪽 크기를 바꾸면 마지막 쪽 경계도 따라 바뀐다', () => {
    const page = paginate(records, 3, 7);
    expect(page.pageCount).toBe(4);
    expect(page.items).toHaveLength(7);
    expect(page.items[0]).toBe('기록-15');
    expect(paginate(records, 4, 7).items).toHaveLength(4);
  });

  it('쪽 번호가 숫자가 아니면 첫 쪽으로 본다', () => {
    expect(paginate(records, Number.NaN).items[0]).toBe('기록-1');
  });

  it('쪽 크기가 양의 수가 아니면 기본 쪽 크기로 나누고 쪽 수는 유한하게 둔다', () => {
    for (const size of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      const page = paginate(records, 1, size);
      expect(page.pageCount).toBe(3);
      expect(page.page).toBe(1);
      expect(page.items).toHaveLength(PAGE_SIZE);
      expect(page.items[0]).toBe('기록-1');
    }
  });

  it('쪽 크기가 소수면 내림해 세고 한 쪽이 최소 한 건은 담는다', () => {
    const page = paginate(records, 1, 2.5);
    expect(page.pageCount).toBe(13);
    expect(page.items).toEqual(['기록-1', '기록-2']);
    expect(paginate(records, 1, 0.5).pageCount).toBe(3);
  });
});
