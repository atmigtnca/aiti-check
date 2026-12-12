import { GRADE_LIMITS, WEIGHTS, gradeGap, type Score } from '../engine/score';

export function ScoreExplainer({ score, text }: { score: Score; text: string }) {
  const chars = text.replace(/\s/g, '').length;
  const gap = gradeGap(score);
  return (
    <details className="score-detail">
      <summary>점수 계산과 다음 등급</summary>
      <ul>
        <li>
          공백을 뺀 {chars.toLocaleString('en-US')}자에 걸린 항목 가중치 합 {score.total}을 비율로 환산합니다: {score.total} ÷ {chars.toLocaleString('en-US')} × 100 ={' '}
          {score.per100}점
        </li>
        <li>
          가중치: 패턴 {['S1', 'S2', 'S3'].map((key) => `${key} ${WEIGHTS[key as 'S1' | 'S2' | 'S3']}`).join(' · ')} · 어휘 우선 {WEIGHTS.change} · 조건부{' '}
          {WEIGHTS.conditional}
        </li>
        <li>
          등급 경계: {GRADE_LIMITS.low}점 미만 낮음 · {GRADE_LIMITS.mid}점 미만 보통 · {GRADE_LIMITS.mid}점 이상 높음
        </li>
        <li>{gap ? `다음 등급(${gap.grade})까지 ${gap.points}점 넘게 줄이면 됩니다.` : '이미 가장 낮은 등급입니다.'}</li>
      </ul>
    </details>
  );
}
