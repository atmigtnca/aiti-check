import { describe, expect, it } from 'vitest';
import type { GenreFilter, GradeFilter } from '../src/history/recordFilters';
import { listCriteria } from '../src/history/exportCriteria';

describe('내려받는 목록의 조건 줄', () => {
  it('아무 조건도 없으면 조건 없음과 최신순을 적는다', () => {
    expect(listCriteria({ query: '', genre: '전체', grade: '전체', sort: 'newest' })).toBe('조건 없음 · 정렬 최신순');
  });

  it('찾기·장르·등급을 고른 차례대로 적고 앞뒤 공백은 버린다', () => {
    expect(listCriteria({ query: '  실험  ', genre: '논문', grade: '보통', sort: 'score' })).toBe(
      '찾기 “실험” · 장르 논문 · 등급 보통 · 정렬 점수 높은 순',
    );
  });

  it('공백뿐인 찾기는 조건으로 세지 않는다', () => {
    expect(listCriteria({ query: '   ', genre: '전체', grade: '낮음', sort: 'title' })).toBe('등급 낮음 · 정렬 제목순');
  });

  it('긴 찾기는 마흔 글자까지 보이고 말줄임표를 붙인다', () => {
    const query = '가'.repeat(45);
    expect(listCriteria({ query, genre: '전체', grade: '전체', sort: 'newest' })).toBe(
      `찾기 “${'가'.repeat(40)}…” · 정렬 최신순`,
    );
  });

  it('줄바꿈과 제어 문자가 든 찾기는 한 줄 조건으로 접어 내보낸다', () => {
    const criteria = listCriteria({ query: '가\n나\r\n다\t라\u0007마', genre: '전체', grade: '전체', sort: 'newest' });
    expect(criteria).toBe('찾기 “가 나 다 라 마” · 정렬 최신순');
    expect(criteria).not.toContain('\n');
  });

  it('공백만 접으면 빈 찾기는 조건으로 세지 않는다', () => {
    expect(listCriteria({ query: '\n\t ', genre: '전체', grade: '전체', sort: 'newest' })).toBe('조건 없음 · 정렬 최신순');
  });

  it('찾기에 든 큰따옴표는 조건 줄의 닫는 따옴표로 읽히지 않게 적는다', () => {
    expect(listCriteria({ query: '가”나 “다', genre: '전체', grade: '전체', sort: 'newest' })).toBe(
      '찾기 “가"나 "다” · 정렬 최신순',
    );
  });

  it('보이지 않는 제로폭 문자만으로 된 찾기는 조건으로 세지 않고 낀 글자는 바로 잇는다', () => {
    expect(listCriteria({ query: '\u200b\u00ad', genre: '전체', grade: '전체', sort: 'newest' })).toBe(
      '조건 없음 · 정렬 최신순',
    );
    expect(listCriteria({ query: '가\u200b나', genre: '전체', grade: '전체', sort: 'newest' })).toBe(
      '찾기 “가나” · 정렬 최신순',
    );
  });

  it('긴 찾기를 자를 때 결합 문자와 이모지 묶음의 중간을 끊지 않는다', () => {
    const combining = listCriteria({
      query: `가${'é'.repeat(45)}`,
      genre: '전체',
      grade: '전체',
      sort: 'newest',
    });
    expect(combining).toBe(`찾기 “가${'é'.repeat(39)}…” · 정렬 최신순`);
    const family = '👨‍👩‍👧‍👦';
    const emoji = listCriteria({
      query: `가${family.repeat(45)}`,
      genre: '전체',
      grade: '전체',
      sort: 'newest',
    });
    expect(emoji).toBe(`찾기 “가${family.repeat(39)}…” · 정렬 최신순`);
  });

  it('없는 장르·등급과 없는 정렬은 조건 없음과 최신순으로 적는다', () => {
    expect(
      listCriteria({
        query: null as unknown as string,
        genre: '없는장르' as GenreFilter,
        grade: '없는등급' as GradeFilter,
        sort: '없는정렬' as never,
      }),
    ).toBe('조건 없음 · 정렬 최신순');
  });

  it('긴 찾기의 잘린 자리 앞 공백도 접어 조건을 한 줄로 둔다', () => {
    const query = `${'가'.repeat(39)}  ${'나'.repeat(10)}`;
    const criteria = listCriteria({ query, genre: '전체', grade: '전체', sort: 'newest' });
    expect(criteria).toBe(`찾기 “${'가'.repeat(39)} …” · 정렬 최신순`);
    expect([...criteria.split('“')[1]!.split('”')[0]!]).toHaveLength(41);
  });
});
