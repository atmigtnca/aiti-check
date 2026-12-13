import { useMemo } from 'react';
import type { AnalysisResult } from '../engine/pipeline';
import { ignoreCost } from '../engine/ignoreCost';
import { GRADE_LIMITS, WEIGHTS, gradeGap } from '../engine/score';
import { type GradePlan, nextGradePlan, ruleScoreImpacts, scoreAfterFixing } from '../engine/scoreImpact';
import { Disclosure } from './Disclosure';

function gradePlanLine(plan: GradePlan): string {
  const shown = plan.rules.reduce((sum, rule) => sum + rule.hits, 0);
  const rest = plan.hits > shown ? ` 외 ${plan.hits - shown}곳` : '';
  const rules = plan.rules.map((rule) => `${rule.ruleId} ${rule.name} ${rule.hits}곳`).join(' · ');
  return `다음 등급(${plan.grade})까지 가중치가 큰 지적 ${plan.hits}곳(가중치 합 ${plan.weight})을 고치면 됩니다 — ${rules}${rest}`;
}

export function ScoreExplainer({ result, all }: { result: AnalysisResult; all: AnalysisResult }) {
  const { score, bodyChars } = result;
  const scope = result.hasMarkup ? '코드·표·링크 주소를 뺀 본문' : '공백을 뺀';
  const gap = gradeGap(score);
  const plan = useMemo(() => nextGradePlan(result), [result]);
  const impacts = useMemo(() => ruleScoreImpacts(result), [result]);
  const combined = useMemo(
    () => (impacts.length > 1 ? scoreAfterFixing(result, impacts.map((impact) => impact.ruleId)) : null),
    [result, impacts],
  );
  const cost = useMemo(() => ignoreCost(result, all), [result, all]);
  return (
    <Disclosure className="score-detail" label="점수 계산과 다음 등급">
      <ul>
        {cost && (
          <li data-testid="ignored-score">
            무시한 지적 {cost.ignoredCount}곳은 점수·등급·걸린 곳 수에서 빼고 셉니다. 모두 되살리면 걸린 곳 {cost.restoredHits}개·{cost.restoredScore.per100}점(
            {cost.restoredScore.grade})이 됩니다{cost.gain > 0 ? ` — 지금보다 ${cost.gain}점 높습니다.` : '.'}
          </li>
        )}
        {bodyChars === 0 ? (
          <li>검사할 본문 글자가 없어 걸린 항목을 더해도 점수는 0점입니다.</li>
        ) : (
          <li>
            {scope} {bodyChars.toLocaleString('en-US')}자에 걸린 항목 가중치 합 {score.total}을 비율로 환산합니다: {score.total} ÷{' '}
            {bodyChars.toLocaleString('en-US')} × 100 = {score.per100}점
          </li>
        )}
        <li>
          가중치: 패턴 {['S1', 'S2', 'S3'].map((key) => `${key} ${WEIGHTS[key as 'S1' | 'S2' | 'S3']}`).join(' · ')} · 어휘 우선 {WEIGHTS.change} · 조건부{' '}
          {WEIGHTS.conditional}
        </li>
        <li>
          등급 경계: {GRADE_LIMITS.low}점 미만 낮음 · {GRADE_LIMITS.mid}점 미만 보통 · {GRADE_LIMITS.mid}점 이상 높음
        </li>
        <li>{gap ? `다음 등급(${gap.grade})까지 ${gap.points}점 넘게 줄이면 됩니다.` : '이미 가장 낮은 등급입니다.'}</li>
        {plan && <li data-testid="grade-plan">{gradePlanLine(plan)}</li>}
      </ul>
      {impacts.length > 0 && (
        <>
          <p className="muted">감점이 큰 규칙부터 고치면 점수가 가장 많이 줄어듭니다. 규칙을 모두 고쳤을 때의 점수입니다.</p>
          <ul data-testid="score-impact">
            {impacts.map((impact) => (
              <li key={impact.ruleId}>
                <strong>{impact.ruleId}</strong> {impact.name} {impact.count}곳 {impact.points}점 · 모두 고치면 {impact.after.per100}점({
                  impact.after.grade})
                {impact.after.grade !== score.grade ? ` ${score.grade}에서 ${impact.after.grade}으로` : ''}
                {impact.gain > 0 ? ` · 지금보다 ${impact.gain}점 낮음` : ' · 지금 점수 그대로'}
              </li>
            ))}
          </ul>
          {combined && (
            <p data-testid="score-impact-combined">
              위 {impacts.length}개 규칙을 한꺼번에 고치면 {score.per100}점에서 {combined.per100}점({combined.grade}
              {combined.grade !== score.grade ? `, ${score.grade}에서 ${combined.grade}으로` : ''})이 됩니다.
            </p>
          )}
        </>
      )}
    </Disclosure>
  );
}
