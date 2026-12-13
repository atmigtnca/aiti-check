import type { FixItem } from './promptBuilder';

export interface RuleBrief {
  ruleId: string;
  ruleName: string;
  count: number;
  points: number;
  prescriptions: readonly string[];
  expressions: readonly string[];
}

export function ruleBriefs(items: readonly FixItem[]): RuleBrief[] {
  const order = new Map<string, number>();
  const briefs: RuleBrief[] = [];
  for (const item of items) {
    const at = order.get(item.ruleId);
    if (at === undefined) {
      order.set(item.ruleId, briefs.length);
      briefs.push({
        ruleId: item.ruleId,
        ruleName: item.ruleName,
        count: 1,
        points: item.points,
        prescriptions: item.prescription.trim() === '' ? [] : [item.prescription],
        expressions: [item.expression],
      });
      continue;
    }
    const brief = briefs[at];
    briefs[at] = {
      ...brief,
      count: brief.count + 1,
      points: brief.points + item.points,
      prescriptions:
        item.prescription.trim() === '' || brief.prescriptions.includes(item.prescription)
          ? brief.prescriptions
          : [...brief.prescriptions, item.prescription],
      expressions: brief.expressions.includes(item.expression) ? brief.expressions : [...brief.expressions, item.expression],
    };
  }
  return briefs.sort(
    (left, right) =>
      right.points - left.points ||
      right.count - left.count ||
      (order.get(left.ruleId) ?? 0) - (order.get(right.ruleId) ?? 0),
  );
}
