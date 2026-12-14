import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('그치지 않을 것입니다 종결의 범위 확장', () => {
  it('시범에 그치지 않을 것입니다를 A-28로 짚는다', () => {
    expect(ruleIds('이 사업은 시범에 그치지 않을 것입니다.')).toContain('A-28');
  });

  it('그치지 않을 겁니다와 그치지 않을 거예요도 A-28로 짚는다', () => {
    expect(ruleIds('이 사업은 시범에 그치지 않을 겁니다.')).toContain('A-28');
    expect(ruleIds('이 사업은 시범에 그치지 않을 거예요.')).toContain('A-28');
    expect(ruleIds('이 사업은 시범에 그치지 않을 것이다.')).toContain('A-28');
  });

  it('일회성에 그치지 않고 있습니다와 그치지 않고 있다도 A-28로 짚는다', () => {
    expect(ruleIds('이 사업은 일회성에 그치지 않고 있습니다.')).toContain('A-28');
    expect(ruleIds('이 사업은 일회성에 그치지 않고 있다.')).toContain('A-28');
    expect(ruleIds('이 사업은 일회성에 그치지 않고 있으며 성과가 쌓인다.')).toContain('A-28');
  });

  it('않지 않은 그쳤다와 그치지 않고 돌아갔다는 A-28로 걸지 않는다', () => {
    expect(ruleIds('비가 그쳤다.')).not.toContain('A-28');
    expect(ruleIds('그는 문 앞에서 그치지 않고 돌아갔다.')).not.toContain('A-28');
  });

  it('그치지 않는다와 그치지 않았습니다는 종전대로 A-28로 짚는다', () => {
    expect(ruleIds('이 사업은 시범에 그치지 않는다.')).toContain('A-28');
    expect(ruleIds('이 사업은 시범에 그치지 않았습니다.')).toContain('A-28');
    expect(ruleIds('이 사업은 단순히 시범에 그치지 않고 있습니다.')).toContain('A-28');
  });
});
