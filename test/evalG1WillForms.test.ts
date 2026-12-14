import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('것으로 보일 것입니다 같은 미래 추측 종결', () => {
  it('것으로 보일 것입니다·겁니다·거예요가 세 번이면 G-1로 짚는다', () => {
    expect(ruleIds('그럴 것으로 보일 것입니다. 그럴 것으로 보일 겁니다. 그럴 것으로 보일 거예요.')).toContain('G-1');
  });

  it('판단될 것입니다와 여겨질 거예요도 세 번이면 G-1로 짚는다', () => {
    expect(ruleIds('성과는 큰 것으로 판단될 것입니다. 반응은 긍정적인 것으로 보일 겁니다. 결론은 타당한 것으로 여겨질 거예요.')).toContain('G-1');
  });

  it('것으로 보일 것입니다 한 번과 보았다고 말한 문장은 G-1로 걸지 않는다', () => {
    expect(ruleIds('그 결과가 좋은 것으로 보일 것입니다.')).not.toContain('G-1');
    expect(ruleIds('그는 결과를 좋은 것으로 보았다고 말했습니다.')).not.toContain('G-1');
  });

  it('것으로 보입니다 세 번은 종전대로 G-1로 짚는다', () => {
    expect(ruleIds('효과적인 것으로 보입니다. 타당한 것으로 보입니다. 그럴 것으로 보입니다.')).toContain('G-1');
  });
});
