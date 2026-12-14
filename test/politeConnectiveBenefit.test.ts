import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('돼서와 되어 연결형 도움 주장', () => {
  it('이 방법이 도움이 돼서 다행입니다를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 돼서 다행입니다.')).toContain('E-1');
  });

  it('이 방법이 도움이 되어 감사합니다를 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 되어 감사합니다.')).toContain('E-1');
  });

  it('이 도구가 도움이 되어 시간을 줄였습니다도 E-1로 짚는다', () => {
    expect(ruleIds('이 도구가 도움이 되어 시간을 줄였습니다.')).toContain('E-1');
  });

  it('도움 없이 돼서로 이어지는 문장은 새로 걸지 않는다', () => {
    expect(ruleIds('갑자기 이슈가 돼서 회의가 미뤄졌습니다.')).not.toContain('E-1');
    expect(ruleIds('자료가 복사본이 되어 있습니다.')).not.toContain('E-1');
  });

  it('종결형 돼요와 줘요 도움 주장은 종전대로 E-1로 짚는다', () => {
    expect(ruleIds('이 방법이 도움이 돼요.')).toContain('E-1');
    expect(ruleIds('이 방법이 도움을 줘요.')).toContain('E-1');
  });
});
