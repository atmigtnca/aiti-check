import { describe, expect, it } from 'vitest';
import { repeatedRules } from '../src/engine/ruleFrequency';
import type { Span } from '../src/engine/types';

function span(ruleId: string, name: string, start: number, end = start + 2, weight = 1): Span {
  return { ruleId, name, start, end, source: 'pattern', text: name, weight, prescription: '' };
}

describe('반복된 규칙 모으기', () => {
  it('한 번만 걸린 규칙은 빼고 두 번 이상 걸린 규칙만 센다', () => {
    const spans = [span('A-3', '~에 있어', 0), span('D-1', '결론적으로', 5), span('A-3', '~에 있어', 10)];
    expect(repeatedRules(spans)).toEqual([{ ruleId: 'A-3', name: '~에 있어', count: 2, severity: undefined }]);
  });

  it('많이 걸린 규칙부터 두고, 횟수가 같으면 규칙 id 순으로 둔다', () => {
    const spans = [
      span('D-1', '결론적으로', 0),
      span('D-1', '결론적으로', 5),
      span('A-3', '~에 있어', 10),
      span('A-3', '~에 있어', 15),
      span('C-11', '연결어미 뒤 쉼표', 20),
      span('C-11', '연결어미 뒤 쉼표', 25),
      span('C-11', '연결어미 뒤 쉼표', 30),
    ];
    expect(repeatedRules(spans).map((rule) => [rule.ruleId, rule.count])).toEqual([
      ['C-11', 3],
      ['A-3', 2],
      ['D-1', 2],
    ]);
  });

  it('한 구간을 겹쳐 안은 같은 규칙 지적은 반복으로 세지 않는다', () => {
    const spans = [span('A-3', '~에 있어', 0, 10), span('A-3', '~에 있어', 2, 4)];
    expect(repeatedRules(spans)).toEqual([]);
  });

  it('겹친 구간에서는 점수에 남는 대표 지적의 규칙만 센다', () => {
    const spans = [
      span('A-3', '~에 있어', 0, 10, 2),
      span('D-1', '결론적으로', 2, 4, 1),
      span('A-3', '~에 있어', 20, 22),
      span('D-1', '결론적으로', 30, 32),
    ];
    expect(repeatedRules(spans).map((rule) => [rule.ruleId, rule.count])).toEqual([['A-3', 2]]);
  });

  it('걸린 곳이 없으면 빈 목록이다', () => {
    expect(repeatedRules([])).toEqual([]);
  });
});
