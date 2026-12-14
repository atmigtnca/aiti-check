import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('될 거예요 미래형 도움 주장', () => {
  it('이 방법이 큰 도움이 될 거예요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 큰 도움이 될 거예요.')).toContain('E-1');
  });

  it('이 방법이 도움이 될 거에요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 될 거에요.')).toContain('E-1');
  });

  it('이 도구가 도움이 될 거예요도 E-1로 짚는다', () => {
    expect(ruleIds('이 도구가 도움이 될 거예요.')).toContain('E-1');
  });

  it('될 거예요 종결만으로 다른 문장은 새로 걸지 않는다', () => {
    expect(ruleIds('회의가 내일 오후로 될 거예요.')).not.toContain('E-1');
    expect(ruleIds('그 파일은 복사본이 될 거예요.')).not.toContain('E-1');
  });

  it('과거형 도움이 됐어요 경험은 종전대로 E-1로 짚지 않는다', () => {
    expect(ruleIds('덕분에 도움이 됐어요.')).not.toContain('E-1');
  });

  it('돼요체 도움 주장은 종전대로 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 돼요.')).toContain('E-1');
  });
});
