import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { markdownList } from '../src/history/listExport';

const DAY = new Date(2026, 11, 13).getTime();

function record(patch: Partial<CheckSummary> = {}): CheckSummary {
  return {
    id: 'a',
    title: '첫 기록',
    memo: '',
    genre: '일반',
    score: 12,
    grade: '보통',
    hitCount: 3,
    topHits: [],
    archived: false,
    createdAt: DAY,
    ...patch,
  };
}

describe('내 기록 Markdown 목록', () => {
  it('머리에 개수와 기준 날짜를 적고 준 순서대로 표를 채운다', () => {
    const md = markdownList([record(), record({ id: 'b', title: '둘째', score: 4, grade: '낮음', hitCount: 0 })], DAY);
    expect(md).toContain('- 기록 2개 · 2026. 12. 13. 기준');
    expect(md).toContain('| 제목 | 장르 | 점수 | 등급 | 걸린 곳 | 저장일 | 메모 |');
    expect(md.indexOf('첫 기록')).toBeLessThan(md.indexOf('둘째'));
    expect(md).toContain('| 둘째 | 일반 | 4 | 낮음 | 0 | 2026. 12. 13. |');
  });

  it('셀 안의 세로줄과 줄바꿈이 표를 깨지 않고 메모를 그대로 담는다', () => {
    const md = markdownList([record({ title: '표|제목', memo: '첫 줄\n둘째 줄' })], DAY);
    expect(md).toContain('| 표\\|제목 |');
    expect(md).toContain('| 첫 줄 둘째 줄 |');
    expect(md.split('\n').filter((line) => line.startsWith('| 표'))).toHaveLength(1);
  });

  it('목록 요약을 평균·최고·최저·걸린 곳 합계와 등급 분포로 적는다', () => {
    const md = markdownList([record(), record({ id: 'b', score: 4, grade: '낮음', hitCount: 0 })], DAY);
    expect(md).toContain('- 평균 8점 · 가장 높은 12점 · 가장 낮은 4점 · 걸린 곳 합계 3개');
    expect(md).toContain('- 등급 분포: 낮음 1개 · 보통 1개 · 높음 0개');
    expect(md).not.toContain('- 보관된 기록');
  });

  it('거른 조건을 머리에 한 줄로 적고, 조건이 없으면 줄을 만들지 않는다', () => {
    const md = markdownList([record()], DAY, '장르 논문 · 정렬 제목순');
    expect(md).toContain('- 조건: 장르 논문 · 정렬 제목순');
    expect(md.indexOf('- 조건:')).toBeLessThan(md.indexOf('- 평균 '));
    expect(markdownList([record()], DAY)).not.toContain('- 조건:');
  });

  it('보관된 기록이 있으면 요약에 그 수를 적는다', () => {
    const md = markdownList([record({ archived: true }), record({ id: 'b' }), record({ id: 'c', archived: true })], DAY);
    expect(md).toContain('- 보관된 기록 2개');
  });

  it('백슬래시와 세로줄이 함께 든 셀도 다음 칸으로 갈라지지 않는다', () => {
    const md = markdownList([record({ title: '백슬래시\\|파이프', memo: '경로\\|메모' })], DAY);
    const row = md.split('\n').find((line) => line.includes('백슬래시')) ?? '';
    const cells: string[] = [];
    let current = '';
    let escaped = false;
    for (const ch of row) {
      if (escaped) {
        current += ch;
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '|') {
        cells.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    expect(row).toContain('백슬래시\\\\\\|파이프');
    expect(cells).toHaveLength(8);
    expect(cells[1].trim()).toBe('백슬래시\\|파이프');
    expect(cells[7].trim()).toBe('경로\\|메모');
  });

  it('셀 안의 캐리지리턴도 한 줄로 합치고 조건 줄도 한 줄로 둔다', () => {
    const md = markdownList([record({ memo: '첫 줄\r둘째 줄' })], DAY, '찾기 "가\n나" · 정렬 제목순');
    expect(md).toContain('| 첫 줄 둘째 줄 |');
    expect(md).toContain('- 조건: 찾기 "가 나" · 정렬 제목순');
    expect(md.split('\n').filter((line) => line.startsWith('- 조건:'))).toHaveLength(1);
  });

  it('빈 목록은 표 없이 없다고 알린다', () => {
    const md = markdownList([], DAY);
    expect(md).toContain('- 기록 0개');
    expect(md).toContain('저장한 기록이 없습니다.');
    expect(md).not.toContain('- 평균 ');
    expect(md).not.toContain('| --- |');
  });
});
