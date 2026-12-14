import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '논문' | '일반', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('목적으로 할 겁니다 같은 미래형도 A-39로 짚음', () => {
  it('"자료 수집을 목적으로 할 겁니다"를 짚는다', () => {
    expect(hits('이 연구는 자료 수집을 목적으로 할 겁니다.', '논문', 'A-39')).toHaveLength(1);
  });

  it('"목적으로 할 거예요"·"목적에 목적을 둘 것입니다"를 짚는다', () => {
    expect(hits('방언 지도 작성을 목적으로 할 거예요.', '논문', 'A-39')).toHaveLength(1);
    expect(hits('현장 조사에 목적을 둘 것입니다.', '논문', 'A-39')).toHaveLength(1);
    expect(hits('실태 파악에 목적을 둘 겁니다.', '논문', 'A-39')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 연구는 방언 지도를 구축하는 사업을 목적으로 한다.', '논문', 'A-39')).toHaveLength(1);
    expect(hits('이 연구는 자료 수집을 목적으로 할 것입니다.', '논문', 'A-39')).toHaveLength(1);
    expect(hits('개선에 목적을 두고 있다.', '논문', 'A-39')).toHaveLength(1);
  });

  it('일반 장르와 목적이 있다 문장은 짚지 않는다', () => {
    expect(hits('자료 수집을 목적으로 할 겁니다.', '일반', 'A-39')).toEqual([]);
    expect(hits('개선에 목적이 있다.', '논문', 'A-39')).toEqual([]);
  });
});
