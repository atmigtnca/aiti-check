import { describe, expect, it } from 'vitest';
import { computeScore } from '../src/engine/score';
import { IMPACT_LIMIT, ruleScoreImpacts, scoreAfterFixing } from '../src/engine/scoreImpact';
import type { Span } from '../src/engine/types';

const bodyChars = 10;

const span = (ruleId: string, weight: number): Span => ({
  ruleId,
  source: 'pattern',
  name: `${ruleId} 이름`,
  text: '가',
  weight,
  prescription: '',
  start: 0,
  end: 1,
});

describe('규칙별 감점 기여', () => {
  it('규칙마다 걸린 횟수와 감점을 합하고 그 규칙만 고친 점수를 낸다', () => {
    const spans = [span('A-3', 2), span('A-3', 2), span('C-1', 1)];
    const [first, second] = ruleScoreImpacts({ spans, bodyChars });
    expect(first).toMatchObject({ ruleId: 'A-3', count: 2, points: 4, gain: 40 });
    expect(first.after).toEqual(computeScore([span('C-1', 1)], bodyChars));
    expect(second).toMatchObject({ ruleId: 'C-1', count: 1, points: 1 });
    expect(second.after).toEqual(computeScore([span('A-3', 2), span('A-3', 2)], bodyChars));
  });

  it('감점이 큰 규칙을 앞세우고 같으면 적게 걸린 규칙, 그다음 번호순이다', () => {
    const spans = [
      span('B-1', 1),
      span('B-1', 1),
      span('B-1', 1),
      span('A-1', 2),
      span('A-1', 2),
      span('C-2', 2),
      span('C-1', 1),
      span('C-1', 1),
    ];
    expect(ruleScoreImpacts({ spans, bodyChars }, 4).map((impact) => impact.ruleId)).toEqual(['A-1', 'B-1', 'C-2', 'C-1']);
    expect(ruleScoreImpacts({ spans, bodyChars })).toHaveLength(IMPACT_LIMIT);
  });

  it('규칙을 모두 고치면 감점이 사라져 0점이 된다', () => {
    const spans = [span('A-3', 2), span('A-3', 2)];
    const [impact] = ruleScoreImpacts({ spans, bodyChars });
    expect(impact.after).toEqual({ total: 0, per100: 0, grade: '낮음' });
  });

  it('걸린 곳이 없으면 빈 목록이다', () => {
    expect(ruleScoreImpacts({ spans: [], bodyChars })).toEqual([]);
  });

  it('규칙 하나를 고쳤을 때 보이는 점수가 얼마나 줄어드는지 감소폭으로 낸다', () => {
    const spans = [span('A-3', 2), span('C-1', 1)];
    const [first] = ruleScoreImpacts({ spans, bodyChars });
    expect(first.gain).toBe(20);
    expect(first.after.per100).toBe(10);
  });

  it('보여 주는 규칙을 한꺼번에 고친 점수는 남은 규칙만 센다', () => {
    const spans = [span('A-3', 2), span('B-1', 2), span('C-1', 2), span('D-4', 1)];
    const shown = ruleScoreImpacts({ spans, bodyChars });
    expect(shown).toHaveLength(IMPACT_LIMIT);
    expect(scoreAfterFixing({ spans, bodyChars }, shown.map((impact) => impact.ruleId))).toEqual(computeScore([span('D-4', 1)], bodyChars));
    expect(scoreAfterFixing({ spans, bodyChars }, ['없는-규칙'])).toEqual(computeScore(spans, bodyChars));
  });
});
