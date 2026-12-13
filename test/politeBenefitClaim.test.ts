import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('돼요체 도움 주장', () => {
  it('이 방법이 도움이 돼요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 돼요.')).toContain('E-1');
  });

  it('이 방법이 도움이 되네요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 되네요.')).toContain('E-1');
  });

  it('이 방법이 도움이 되죠를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 되죠.')).toContain('E-1');
  });

  it('도움이 돼요만으로 온 문장도 E-1로 짚는다', () => {
    expect(ruleIds('도움이 돼요.')).toContain('E-1');
  });

  it('돼요 종결만으로 다른 혜택 주장은 새로 걸지 않는다', () => {
    expect(ruleIds('오늘은 날씨가 좋아요.')).not.toContain('E-1');
    expect(ruleIds('저녁에 만나요.')).not.toContain('E-1');
  });

  it('과거형 도움이 됐어요는 E-1로 짚지 않는다', () => {
    expect(ruleIds('덕분에 도움이 됐어요.')).not.toContain('E-1');
  });

  it('안 돼요 금지 문장을 E-1로 짚지 않는다', () => {
    expect(ruleIds('이렇게 하면 안 돼요.')).not.toContain('E-1');
  });
});
