import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { filterChecks } from '../src/history/filterChecks';

function summary(overrides: Partial<CheckSummary>): CheckSummary {
  return {
    id: 'a',
    title: '보고서 초안',
    memo: '',
    genre: '일반',
    score: 1.2,
    grade: '보통',
    hitCount: 0,
    topHits: [],
    archived: false,
    createdAt: 1_700_000_000_000,
    ...overrides,
  };
}

const records = [
  summary({ id: 'a', title: '보고서 초안', memo: '비용 절감 문단' }),
  summary({ id: 'b', title: '논문 서론', memo: '' }),
  summary({ id: 'c', title: '메일 회신', memo: '일정 조율' }),
];

describe('기록 찾기', () => {
  it('찾는 말이 비어 있으면 모든 기록을 그대로 보여 준다', () => {
    expect(filterChecks(records, '').map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(filterChecks(records, '   ').map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('제목의 일부 글자로 찾는다', () => {
    expect(filterChecks(records, '논문').map((r) => r.id)).toEqual(['b']);
    expect(filterChecks(records, ' 초안 ').map((r) => r.id)).toEqual(['a']);
  });

  it('메모로도 찾고, 영문 대소문자는 가리지 않는다', () => {
    expect(filterChecks(records, '일정').map((r) => r.id)).toEqual(['c']);
    expect(filterChecks([summary({ id: 'd', title: 'Draft Plan' })], 'draft').map((r) => r.id)).toEqual(['d']);
  });

  it('분해된 글자로 쓴 검색어도 조합된 제목을 찾고 그 반대도 찾는다', () => {
    expect(filterChecks(records, '보고서'.normalize('NFD')).map((r) => r.id)).toEqual(['a']);
    const decomposed = [summary({ id: 'd', title: '논문 서론'.normalize('NFD') })];
    expect(filterChecks(decomposed, '논문').map((r) => r.id)).toEqual(['d']);
  });

  it('맞는 기록이 없으면 빈 목록을 돌려준다', () => {
    expect(filterChecks(records, '없는말')).toEqual([]);
  });

  it('제목이나 메모가 문자열이 아니면 그 값의 이름으로는 찾지 않는다', () => {
    const broken = [
      summary({ id: 'a', title: null as unknown as string }),
      summary({ id: 'b', title: undefined as unknown as string }),
      summary({ id: 'c', title: {} as unknown as string }),
      summary({ id: 'd', memo: true as unknown as string }),
      summary({ id: 'e', title: 42 as unknown as string }),
    ];
    expect(filterChecks(broken, 'null')).toEqual([]);
    expect(filterChecks(broken, 'undefined')).toEqual([]);
    expect(filterChecks(broken, 'object')).toEqual([]);
    expect(filterChecks(broken, 'true')).toEqual([]);
    expect(filterChecks(broken, '42')).toEqual([]);
  });

  it('찾는 말이 문자열이 아니면 조건 없이 보여 주고 빈 기록은 건너뛴다', () => {
    expect(filterChecks(records, null as unknown as string).map((r) => r.id)).toEqual(['a', 'b', 'c']);
    const withEmpty = [null, summary({ id: 'b', title: '논문 서론' })] as unknown as CheckSummary[];
    expect(filterChecks(withEmpty, '논문').map((r) => r.id)).toEqual(['b']);
  });
});
