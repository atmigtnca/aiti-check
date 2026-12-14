import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('도전이자 기회 같은 역순쌍도 D-16으로 짚음', () => {
  it('"도전이자 기회"와 "위기이자 도전"을 짚는다', () => {
    expect(hits('이 변화는 도전이자 기회입니다. 그 시기는 위기이자 도전입니다.', 'D-16')).toHaveLength(2);
  });

  it('"기회이자 위기"와 "도전이자 위기"를 짚는다', () => {
    expect(hits('새 질서는 기회이자 위기입니다. 이 과제는 도전이자 위기입니다.', 'D-16')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('새 질서는 기회이자 도전입니다. 그 시기는 위기이자 기회입니다.', 'D-16')).toHaveLength(2);
    expect(hits('이것은 기회와 도전입니다. 저것은 새로운 기회와 도전입니다.', 'D-16')).toHaveLength(2);
  });

  it('이자 없이 쓴 문장은 짚지 않는다', () => {
    expect(hits('그는 도전을 기회로 삼았다. 그녀는 위기를 기회로 바꾸었다.', 'D-16')).toEqual([]);
  });
});
