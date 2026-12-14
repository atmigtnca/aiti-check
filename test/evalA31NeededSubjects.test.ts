import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('확인 필요한 시점 명사도 A-31로 짚음', () => {
  it('"확인 필요한 시점입니다"를 짚는다', () => {
    expect(doubled('확인이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('"실천 필요한 시점입니다"를 짚는다', () => {
    expect(doubled('실천이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('"논의가 필요한 시점입니다"를 짚는다', () => {
    expect(doubled('논의가 필요한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('종전 명사는 그대로 짚는다', () => {
    expect(doubled('판단이 필요한 시점입니다.', 'A-31')).toHaveLength(2);
    expect(doubled('실행이 시급한 시점입니다.', 'A-31')).toHaveLength(2);
  });

  it('시점 없는 문장은 짚지 않는다', () => {
    expect(doubled('확인이 필요한 순간입니다.', 'A-31')).toEqual([]);
    expect(doubled('확인 기준이 필요합니다.', 'A-31')).toEqual([]);
  });
});
