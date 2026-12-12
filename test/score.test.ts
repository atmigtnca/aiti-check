import { describe, expect, it } from 'vitest';
import { WEIGHTS, computeScore, spanWeight } from '../src/engine/score';

describe('점수 공식', () => {
  it('가중치는 S1 3, S2 2, S3 1, change 2, conditional 1', () => {
    expect(WEIGHTS).toEqual({ S1: 3, S2: 2, S3: 1, change: 2, conditional: 1 });
    expect(spanWeight({ source: 'pattern', severity: 'S1' })).toBe(3);
    expect(spanWeight({ source: 'lexicon', tier: 'conditional' })).toBe(1);
  });

  it('100자당 점수 = 가중치 합 / 공백 뺀 글자 수 × 100', () => {
    const text = '가'.repeat(200) + ' '.repeat(50);
    const s = computeScore([{ weight: 3 }, { weight: 2 }, { weight: 1 }], text);
    expect(s).toEqual({ total: 6, per100: 3, grade: '높음' });
  });

  it('등급 경계: 1 미만 낮음, 3 미만 보통, 3 이상 높음', () => {
    const text = '가'.repeat(100);
    expect(computeScore([], text).grade).toBe('낮음');
    expect(computeScore([{ weight: 1 }], text).grade).toBe('보통');
    expect(computeScore([{ weight: 2.99 }], text).grade).toBe('보통');
    expect(computeScore([{ weight: 3 }], text).grade).toBe('높음');
    expect(computeScore([], '').per100).toBe(0);
  });
});
