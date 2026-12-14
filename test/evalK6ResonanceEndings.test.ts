import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('깊은 울림을 줍니다 종결의 감상 마무리', () => {
  it('이 장면은 깊은 울림을 줍니다를 K-6로 짚는다', () => {
    expect(ruleIds('이 장면은 깊은 울림을 줍니다.')).toContain('K-6');
  });

  it('깊은 울림을 주었다와 주었습니다도 K-6로 짚는다', () => {
    expect(ruleIds('이 장면은 깊은 울림을 주었다.')).toContain('K-6');
    expect(ruleIds('이 장면은 깊은 울림을 주었습니다.')).toContain('K-6');
  });

  it('깊은 울림을 준 장면과 울림을 준다은 종전대로 K-6로 짚는다', () => {
    expect(ruleIds('깊은 울림을 준 장면이 남았다.')).toContain('K-6');
    expect(ruleIds('이 장면은 깊은 울림을 준다.')).toContain('K-6');
  });

  it('울림이 컸다와 깊은 여운이 남았다는 K-6로 걸지 않는다', () => {
    expect(ruleIds('그 장면은 울림이 컸다.')).not.toContain('K-6');
    expect(ruleIds('그 장면은 깊은 여운이 남았다.')).not.toContain('K-6');
  });
});
