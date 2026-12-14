import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('판단이 필요한 시점입니다 같은 명사도 A-31로 짚음', () => {
  it('"판단이 필요한 시점입니다"를 짚는다', () => {
    expect(doubled('판단이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('"실행이 필요한 시점입니다"를 짚는다', () => {
    expect(doubled('실행이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('"결정이 필요한 시점입니다"를 짚는다', () => {
    expect(doubled('결정이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('"실행이 시급한 시점입니다"를 짚는다', () => {
    expect(doubled('실행이 시급한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('종전 명사는 그대로 짚는다', () => {
    expect(doubled('준비가 필요한 시점입니다.', 'A-31')).toHaveLength(2);
    expect(doubled('관심이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('시점 없는 문장은 짚지 않는다', () => {
    expect(doubled('판단이 필요한 순간입니다.', 'A-31')).toEqual([]);
    expect(doubled('판단 기준이 필요합니다.', 'A-31')).toEqual([]);
  });
});
