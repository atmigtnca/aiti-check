import { describe, expect, it } from 'vitest';
import { WEIGHTS, computeScore, gradeGap, spanWeight } from '../src/engine/score';

describe('점수 공식', () => {
  it('가중치는 S1 6, S2 2, S3 0, change 2, conditional 1, strong 4', () => {
    expect(WEIGHTS).toEqual({ S1: 6, S2: 2, S3: 0, change: 2, conditional: 1, strong: 4 });
    expect(spanWeight({ source: 'pattern', severity: 'S1' })).toBe(6);
    expect(spanWeight({ source: 'pattern', severity: 'S3' })).toBe(0);
    expect(spanWeight({ source: 'lexicon', tier: 'conditional' })).toBe(1);
    expect(spanWeight({ source: 'lexicon', tier: 'strong' })).toBe(4);
  });

  it('100자당 점수 = 가중치 합 / 본문 글자 수 × 100', () => {
    const s = computeScore([{ weight: 3 }, { weight: 2 }, { weight: 1 }], 200);
    expect(s).toEqual({ total: 6, per100: 3, grade: '높음' });
  });

  it('등급 경계: 1 미만 낮음, 3 미만 보통, 3 이상 높음', () => {
    expect(computeScore([], 100).grade).toBe('낮음');
    expect(computeScore([{ weight: 1 }], 100).grade).toBe('보통');
    expect(computeScore([{ weight: 2.99 }], 100).grade).toBe('보통');
    expect(computeScore([{ weight: 3 }], 100).grade).toBe('높음');
    expect(computeScore([], 0).per100).toBe(0);
  });

  it('다음 등급까지 넘게 줄여야 하는 점수를 등급별로 알려 준다', () => {
    expect(gradeGap({ total: 7, per100: 4.9, grade: '높음' })).toEqual({ grade: '보통', points: 1.9 });
    expect(gradeGap({ total: 5, per100: 2, grade: '보통' })).toEqual({ grade: '낮음', points: 1 });
    expect(gradeGap({ total: 0, per100: 0, grade: '낮음' })).toBeNull();
  });

  it('경계에 딱 걸린 점수는 0.01점 넘게 줄여야 등급이 바뀐다고 본다', () => {
    expect(gradeGap({ total: 3, per100: 3, grade: '높음' })?.points).toBe(0.01);
    expect(gradeGap({ total: 1, per100: 1, grade: '보통' })?.points).toBe(0.01);
  });
});
