import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { HISTORY_RULE_LIMIT, historyRuleTally } from '../src/rules/historyRules';

function summary(topHits: CheckSummary['topHits']): CheckSummary {
  return {
    id: 'c1',
    title: '기록',
    memo: '',
    genre: '일반',
    score: 1,
    grade: '낮음',
    hitCount: topHits.length,
    topHits,
    archived: false,
    createdAt: 1,
  };
}

const hit = (ruleId: string, label: string) => ({ ruleId, label, sentence: 1 });

describe('저장한 기록의 규칙 tally', () => {
  it('기록마다 담긴 상위 항목을 규칙별로 세어 많은 순서로 상위 5개만 남긴다', () => {
    const records = [
      summary([hit('A-1', '이중 수식'), hit('B-2', '번역투')]),
      summary([hit('A-1', '이중 수식')]),
      summary([hit('C-3', '열거')]),
      summary([hit('D-4', '추측')]),
      summary([hit('E-5', '피동')]),
      summary([hit('F-6', '평가')]),
    ];
    expect(historyRuleTally(records).rules).toEqual([
      { ruleId: 'A-1', name: '이중 수식', count: 2 },
      { ruleId: 'B-2', name: '번역투', count: 1 },
      { ruleId: 'C-3', name: '열거', count: 1 },
      { ruleId: 'D-4', name: '추측', count: 1 },
      { ruleId: 'E-5', name: '피동', count: 1 },
    ]);
  });

  it('상위 목록에 들지 않은 규칙도 규칙별 횟수에는 그대로 남는다', () => {
    const records = [summary([hit('A-1', '이중 수식')]), summary([hit('B-2', '번역투')]), summary([hit('B-2', '번역투')])];
    const tally = historyRuleTally(records, 1);
    expect(tally.rules).toEqual([{ ruleId: 'B-2', name: '번역투', count: 2 }]);
    expect([...tally.counts]).toEqual([
      ['A-1', 1],
      ['B-2', 2],
    ]);
  });

  it('같은 횟수면 규칙 번호 순서로 정렬한다', () => {
    const records = [summary([hit('C-3', '열거'), hit('A-1', '이중 수식')])];
    expect(historyRuleTally(records).rules.map((rule) => rule.ruleId)).toEqual(['A-1', 'C-3']);
  });

  it('깨진 기록과 상위 항목은 건너뛰고 빈 규칙 번호는 세지 않으며 숫자 이름은 뒤의 글자 이름으로 채운다', () => {
    const records = [
      null,
      { ...summary([]), topHits: null },
      summary([
        null as unknown as CheckSummary['topHits'][number],
        hit('', '빈 규칙'),
        hit(42 as unknown as string, '숫자 규칙'),
        hit('A-1', 7 as unknown as string),
        hit('A-1', '이중 수식'),
      ]),
    ] as unknown as CheckSummary[];
    const tally = historyRuleTally(records);
    expect(tally.rules).toEqual([{ ruleId: 'A-1', name: '이중 수식', count: 2 }]);
    expect([...tally.counts]).toEqual([['A-1', 2]]);
  });

  it('없는 상한은 기본 다섯 개로 보고 음수 상한은 아무 규칙도 남기지 않는다', () => {
    const records = ['A-1', 'B-2', 'C-3', 'D-4', 'E-5', 'F-6'].map((ruleId) => summary([hit(ruleId, ruleId)]));
    expect(historyRuleTally(records, Number.NaN).rules).toHaveLength(HISTORY_RULE_LIMIT);
    const none = historyRuleTally(records, -1);
    expect(none.rules).toEqual([]);
    expect(none.counts.size).toBe(6);
  });

  it('저장한 기록이 없으면 빈 목록과 빈 횟수다', () => {
    expect(historyRuleTally([])).toEqual({ rules: [], counts: new Map() });
    expect(historyRuleTally([summary([])]).rules).toEqual([]);
    expect(HISTORY_RULE_LIMIT).toBe(5);
  });
});
