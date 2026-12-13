import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('되겠어요 종결의 도움 주장', () => {
  it('이 방법이 도움이 되겠어요와 되겠습니다를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 되겠어요.')).toContain('E-1');
    expect(ruleIds('이 방법이 도움이 되겠습니다.')).toContain('E-1');
  });

  it('이 방법이 도움이 되겠네요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 되겠네요.')).toContain('E-1');
  });

  it('이 도구가 도움이 되겠어요도 E-1로 짚는다', () => {
    expect(ruleIds('이 도구가 도움이 되겠어요.')).toContain('E-1');
  });

  it('도움 없이 되겠어요로 끝나는 문장은 새로 걸지 않는다', () => {
    expect(ruleIds('회의 자료가 준비되겠어요.')).not.toContain('E-1');
  });

  it('과거형 도움이 됐어요는 경험담이라 E-1로 걸지 않고 될게요는 종전대로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 됐어요.')).not.toContain('E-1');
    expect(ruleIds('이 방법이 도움이 될게요.')).toContain('E-1');
  });
});
