import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('환경이 바뀔 수 있을 것입니다 같은 변화 어간도 A-42로 짚음', () => {
  it('"환경이 바뀔 수 있을 것입니다"를 A-42로 짚는다', () => {
    expect(hits('환경이 바뀔 수 있을 것입니다.', 'A-42')).toHaveLength(1);
  });

  it('"세상은 달라져 갈 것입니다"와 "일상은 변할 수 있을 것입니다"도 A-42로 짚는다', () => {
    expect(hits('세상은 달라져 갈 것입니다.', 'A-42')).toHaveLength(1);
    expect(hits('일상은 변할 수 있을 것입니다.', 'A-42')).toHaveLength(1);
    expect(hits('일상은 변할 수도 있을 겁니다.', 'A-42')).toHaveLength(1);
  });

  it('"달라질 수 있을 것입니다"는 종전대로 A-42로 짚는다', () => {
    expect(hits('모습이 달라질 수 있을 것입니다.', 'A-42')).toHaveLength(1);
  });

  it('막연한 수 있을 예고가 없는 문장은 A-42로 걸지 않는다', () => {
    expect(hits('일정이 바뀔 예정이라 자료를 챙겼다.', 'A-42')).toEqual([]);
    expect(hits('그는 달라질 일정에 대비해 자료를 챙겼다.', 'A-42')).toEqual([]);
  });
});
