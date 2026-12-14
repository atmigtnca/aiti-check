import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('결국 관건은 실행입니다 같은 자기 정리 변형', () => {
  it('결국 관건은 실행입니다와 결국 관건은 속도입니다를 A-38로 짚는다', () => {
    expect(ruleIds('결국 관건은 실행입니다.')).toContain('A-38');
    expect(ruleIds('결국 관건은 속도입니다.')).toContain('A-38');
  });

  it('핵심은 결국 실행입니다와 요점은 결국 속도입니다도 A-38로 짚는다', () => {
    expect(ruleIds('핵심은 결국 실행입니다.')).toContain('A-38');
    expect(ruleIds('요점은 결국 속도입니다.')).toContain('A-38');
  });

  it('요점은 회의가 길다는 점입니다와 그는 결국 핵심을 짚어 냈습니다는 A-38로 걸지 않는다', () => {
    expect(ruleIds('요점은 회의가 길다는 점입니다.')).not.toContain('A-38');
    expect(ruleIds('그는 결국 핵심을 짚어 냈습니다.')).not.toContain('A-38');
  });

  it('결국 핵심은 실행입니다와 결국 요점은 속도입니다는 종전대로 A-38로 짚는다', () => {
    expect(ruleIds('결국 핵심은 실행입니다.')).toContain('A-38');
    expect(ruleIds('결국 요점은 속도입니다.')).toContain('A-38');
  });
});
