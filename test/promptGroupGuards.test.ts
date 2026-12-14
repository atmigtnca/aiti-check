import { describe, expect, it } from 'vitest';
import { fixGroups, type FixItem } from '../src/prompt/promptBuilder';

function item(sentence: number, ruleId: string): FixItem {
  return {
    ruleId,
    sentence,
    sentenceText: `${sentence}번 문장 원문`,
    expression: `${ruleId} 표현`,
    ruleName: ruleId,
    prescriptions: [],
    points: 1,
  };
}

describe('프롬프트 문장 묶음', () => {
  it('어긋난 순서로 들어온 같은 문장의 지적을 한 묶음으로 합친다', () => {
    const groups = fixGroups([item(2, 'A'), item(1, 'B'), item(2, 'C'), item(3, 'D'), item(1, 'E')]);
    expect(groups.map((group) => [group.sentence, group.items.map((entry) => entry.ruleId)])).toEqual([
      [2, ['A', 'C']],
      [1, ['B', 'E']],
      [3, ['D']],
    ]);
  });

  it('문장 순서대로 들어온 지적은 종전처럼 묶는다', () => {
    const groups = fixGroups([item(1, 'A'), item(1, 'B'), item(2, 'C')]);
    expect(groups.map((group) => [group.sentence, group.items.length])).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });

  it('빈 목록은 빈 묶음을 돌려준다', () => {
    expect(fixGroups([])).toEqual([]);
  });
});
