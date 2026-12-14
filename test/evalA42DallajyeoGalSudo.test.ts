import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('세상은 달라져 갈 수도 있을 것입니다 같은 완곡형도 A-42로 짚음', () => {
  it('"세상은 달라져 갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('세상은 달라져 갈 수도 있을 것입니다.', 'A-42')).toHaveLength(2);
  });

  it('"달라져 갈 수 있을 것입니다"와 "달라져 갈 수도 있을 겁니다"를 짚는다', () => {
    expect(doubled('세상은 달라져 갈 수 있을 것입니다.', 'A-42')).toHaveLength(2);
    expect(doubled('일상은 달라져 갈 수도 있을 겁니다.', 'A-42')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('세상은 달라져 갈 것입니다.', 'A-42')).toHaveLength(2);
    expect(doubled('환경이 바뀔 수도 있을 것입니다.', 'A-42')).toHaveLength(2);
  });

  it('과거 사실 문장에서는 짚지 않는다', () => {
    expect(doubled('세상은 달라졌습니다.', 'A-42')).toEqual([]);
    expect(doubled('환경은 달라져 있었습니다.', 'A-42')).toEqual([]);
  });
});
