import { describe, expect, it } from 'vitest';
import { distinctSpans } from '../src/engine/overlaps';
import { computeScore } from '../src/engine/score';
import { IMPACT_LIMIT, PLAN_RULE_LIMIT, nextGradePlan, ruleScoreImpacts, scoreAfterFixing } from '../src/engine/scoreImpact';
import type { Span } from '../src/engine/types';

const bodyChars = 10;

let rangeStart = 0;

const span = (ruleId: string, weight: number): Span => {
  const start = (rangeStart += 2);
  return {
    ruleId,
    source: 'pattern',
    name: `${ruleId} 이름`,
    text: '가',
    weight,
    prescription: '',
    start,
    end: start + 1,
  };
};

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

describe('다음 등급까지 고칠 곳', () => {
  const planOf = (spans: Span[], chars = 100) => nextGradePlan({ spans, bodyChars: chars, score: computeScore(distinctSpans(spans), chars) });

  it('가중치가 큰 지적부터 세어 가장 적은 수로 다음 등급에 닿는 조합을 낸다', () => {
    const spans = [span('A-1', 3), span('B-2', 3), span('C-3', 1)];
    expect(planOf(spans)).toEqual({
      grade: '보통',
      points: 4,
      hits: 2,
      weight: 6,
      rules: [
        { ruleId: 'A-1', name: 'A-1 이름', hits: 1 },
        { ruleId: 'B-2', name: 'B-2 이름', hits: 1 },
      ],
    });
  });

  it('무게가 같으면 먼저 나온 지적을 세고, 걸린 곳이 적어도 가중치가 크면 앞선다', () => {
    const spans = [span('B-2', 2), span('A-1', 3), span('C-3', 2)];
    expect(planOf(spans)?.rules.map((rule) => rule.ruleId)).toEqual(['A-1', 'B-2']);
    expect(planOf(spans)?.hits).toBe(2);
    expect(planOf(spans)?.weight).toBe(5);
  });

  it('이미 낮음 등급이면 다음 등급이 없다', () => {
    expect(planOf([span('A-1', 2)], 400)).toBeNull();
    expect(planOf([])).toBeNull();
  });

  it('보통 등급에서 낮음까지 필요한 지적 수도 같은 방식으로 센다', () => {
    const plan = planOf([span('A-1', 1), span('B-2', 1)]);
    expect(plan).toMatchObject({ grade: '낮음', hits: 2, weight: 2 });
  });

  it('규칙 목록은 세 개까지만 보이고 남은 지적 수는 따로 센다', () => {
    const spans = [span('A-1', 3), span('B-1', 3), span('C-1', 3), span('D-1', 3), span('E-1', 3)];
    const plan = planOf(spans, 300);
    expect(plan?.rules).toHaveLength(PLAN_RULE_LIMIT);
    expect(plan?.hits).toBe(3);
    expect(plan?.weight).toBe(9);
    const planMany = planOf([...spans, ...spans, ...spans], 100);
    expect(planMany?.hits).toBeGreaterThan(planMany!.rules.reduce((sum, rule) => sum + rule.hits, 0));
  });
});
