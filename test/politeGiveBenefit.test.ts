import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('줘요 종결의 도움 주장', () => {
  it('이 방법이 도움을 줘요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움을 줘요.')).toContain('E-1');
  });

  it('이 방법이 큰 도움을 줘요를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 큰 도움을 줘요.')).toContain('E-1');
  });

  it('이 도구가 도움을 줘요도 E-1로 짚는다', () => {
    expect(ruleIds('이 도구가 도움을 줘요.')).toContain('E-1');
  });

  it('도움 없이 줘요로 끝나는 문장은 새로 걸지 않는다', () => {
    expect(ruleIds('회의 자료를 줘요.')).not.toContain('E-1');
    expect(ruleIds('그 파일을 복사해서 줘요.')).not.toContain('E-1');
  });

  it('과거형 도움을 줬어요 경험은 종전대로 E-1로 짚지 않는다', () => {
    expect(ruleIds('덕분에 도움을 줬어요.')).not.toContain('E-1');
  });

  it('도움을 줍니다는 종전대로 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움을 줍니다.')).toContain('E-1');
  });
});
