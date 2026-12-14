import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('묵묵히·변함없이 나아가는 다짐', () => {
  it('묵묵히 나아가겠습니다를 A-37로 짚는다', () => {
    expect(ruleIds('묵묵히 나아가겠습니다.')).toContain('A-37');
  });

  it('변함없이 나아가겠습니다와 변함없이 이행하겠습니다도 A-37로 짚는다', () => {
    expect(ruleIds('변함없이 나아가겠습니다.')).toContain('A-37');
    expect(ruleIds('변함없이 이행하겠습니다.')).toContain('A-37');
  });

  it('묵묵히 추진하겠습니다와 묵묵히 수행하겠습니다도 A-37로 짚는다', () => {
    expect(ruleIds('묵묵히 추진하겠습니다.')).toContain('A-37');
    expect(ruleIds('묵묵히 수행하겠습니다.')).toContain('A-37');
  });

  it('부사만 있거나 일 행동만 말하면 A-37로 걸지 않는다', () => {
    expect(ruleIds('그는 현장에서 묵묵히 일했다.')).not.toContain('A-37');
    expect(ruleIds('그는 묵묵히 자료를 정리했다.')).not.toContain('A-37');
    expect(ruleIds('규칙은 변함없이 적용된다.')).not.toContain('A-37');
  });

  it('흔들림 없이 나아가겠습니다는 종전대로 A-37로 짚는다', () => {
    expect(ruleIds('흔들림 없이 나아가겠습니다.')).toContain('A-37');
  });
});
