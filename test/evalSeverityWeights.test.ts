import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WEIGHTS } from '../src/engine/score';

describe('강한 규칙과 약한 규칙의 공동 무게', () => {
  it('S1 무게는 여섯이고 S3 무게는 영이다', () => {
    expect(WEIGHTS.S1).toBe(6);
    expect(WEIGHTS.S3).toBe(0);
  });

  it('약한 지적만 걸린 글은 표시하되 점수는 올리지 않는다', () => {
    const result = analyze('학교에서의 생활은 즐겁고 직장에서의 생활은 바쁘다.', '일반');
    const hits = result.spans.filter((span) => span.ruleId === 'A-19');
    expect(hits).toHaveLength(2);
    expect(hits.every((span) => span.weight === 0)).toBe(true);
    expect(result.score.total).toBe(0);
    expect(result.score.grade).toBe('낮음');
  });

  it('강한 지적 하나가 여섯 점으로 셈', () => {
    const result = analyze('허가 없이 통관되지 않을 수 있으므로 구매 전에 확인해야 합니다.', '일반');
    expect(result.spans.filter((span) => span.ruleId === 'A-42')).toHaveLength(1);
    expect(result.score.total).toBe(6);
  });

  it('논문 연결어미 쉼표 강등분은 표시하되 점수는 올리지 않는다', () => {
    const result = analyze('하고, 먹으며, 자지만, 끝.', '논문');
    const hits = result.spans.filter((span) => span.ruleId === 'C-11');
    expect(hits).toHaveLength(2);
    expect(hits.every((span) => span.severity === 'S3' && span.weight === 0)).toBe(true);
  });
});
