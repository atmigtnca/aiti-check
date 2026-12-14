import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('달라질 수 있게 연결도 A-42로 짚음', () => {
  it('"달라질 수 있게 됩니다"를 짚는다', () => {
    expect(hits('앞으로는 모든 것이 달라질 수 있게 됩니다.', 'A-42')).toHaveLength(1);
  });

  it('"달라질 수 있게 되었다"를 짚는다', () => {
    expect(hits('생활이 달라질 수 있게 되었다.', 'A-42')).toHaveLength(1);
  });

  it('"달라질 수도 있습니다"를 짚는다', () => {
    expect(hits('이 정책으로 생활이 달라질 수도 있습니다.', 'A-42')).toHaveLength(1);
  });

  it('"달라질 수 있게 될 것입니다"를 짚는다', () => {
    expect(hits('이 변화로 일상이 달라질 수 있게 될 것입니다.', 'A-42')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('생활이 달라질 수 있다.', 'A-42')).toHaveLength(1);
    expect(hits('생활이 달라질 수 있습니다.', 'A-42')).toHaveLength(1);
  });

  it('부정·사실 문장은 짚지 않는다', () => {
    expect(hits('생활이 달라질 수 없었다.', 'A-42')).toEqual([]);
    expect(hits('그는 달라질 일정에 대비해 자료를 챙겼다.', 'A-42')).toEqual([]);
  });
});
