import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('본질을 파고든 분석도 K-4로 짚음', () => {
  it('"본질을 파고든 분석"을 짚는다', () => {
    expect(hits('그는 본질을 파고든 분석을 내놓았다. 그녀는 본질을 파고든 글을 남겼다.', 'K-4')).toHaveLength(2);
  });

  it('"핵심을 파고드는 글"을 짚는다', () => {
    expect(hits('그는 핵심을 파고드는 글을 썼다. 그녀는 핵심을 파고드는 보고서를 냈다.', 'K-4')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('그는 본질을 꿰뚫는 분석을 내놓았다. 그녀는 핵심을 관통하는 글을 썼다.', 'K-4')).toHaveLength(2);
  });

  it('대상이 없는 사실 문장은 짚지 않는다', () => {
    expect(hits('물은 바위를 파고들어 길을 냈다. 탐침 장비는 땅을 파고들어 들어갔다.', 'K-4')).toEqual([]);
    expect(hits('그는 본질에 관한 자료를 모았다. 그녀는 핵심 자료를 챙겼다.', 'K-4')).toEqual([]);
  });
});
