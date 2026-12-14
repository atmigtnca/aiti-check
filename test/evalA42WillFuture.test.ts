import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('달라질 수 있을 겁니다 같은 미래 가능형', () => {
  it('달라질 수 있을 겁니다와 달라질 수 있을 거예요를 A-42로 짚는다', () => {
    expect(ruleIds('앞으로 상황이 달라질 수 있을 겁니다.')).toContain('A-42');
    expect(ruleIds('앞으로 상황이 달라질 수 있을 거예요.')).toContain('A-42');
  });

  it('달라질 수 있을 것입니다와 달라질 수도 있을 겁니다도 A-42로 짚는다', () => {
    expect(ruleIds('모습이 달라질 수 있을 것입니다.')).toContain('A-42');
    expect(ruleIds('이 정책으로 일상이 달라질 수도 있을 겁니다.')).toContain('A-42');
  });

  it('색을 바꿀 수 있을 것입니다와 자료를 고칠 수 있습니다는 A-42로 걸지 않는다', () => {
    expect(ruleIds('그는 색을 바꿀 수 있을 것입니다.')).not.toContain('A-42');
    expect(ruleIds('자료를 고칠 수 있습니다.')).not.toContain('A-42');
  });

  it('달라질 수 있습니다와 달라질 수도 있습니다는 종전대로 A-42로 짚는다', () => {
    expect(ruleIds('앞으로 달라질 수 있습니다.')).toContain('A-42');
    expect(ruleIds('앞으로 달라질 수도 있습니다.')).toContain('A-42');
  });
});
