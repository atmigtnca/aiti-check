import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('도전과 기회 같은 과 연결 쌍도 D-16으로 짚음', () => {
  it('"도전과 기회 사이에 서 있다"를 짚는다', () => {
    expect(hits('도전과 기회 사이에 서 있다.', '일반', 'D-16')).toHaveLength(1);
  });

  it('"기회와 위기 사이에서 방향을 정한다"와 "위기와 기회"를 짚는다', () => {
    expect(hits('기회와 위기 사이에서 방향을 정한다.', '일반', 'D-16')).toHaveLength(1);
    expect(hits('위기와 기회 사이에서 방향을 정한다.', '일반', 'D-16')).toHaveLength(1);
  });

  it('"위기와 도전"과 "도전과 위기"도 짚는다', () => {
    expect(hits('위기와 도전의 시대를 살아간다.', '일반', 'D-16')).toHaveLength(1);
    expect(hits('도전과 위기가 반복된다.', '일반', 'D-16')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('기회와 도전이 공존한다.', '일반', 'D-16')).toHaveLength(1);
    expect(hits('도전이자 기회가 될 것이다.', '일반', 'D-16')).toHaveLength(1);
  });

  it('낱말 하나만 있는 문장과 사실 보고에서는 짚지 않는다', () => {
    expect(hits('이 사업은 새로운 기회를 만들었다.', '일반', 'D-16')).toEqual([]);
    expect(hits('팀은 위기를 극복하고 기회를 잡았다.', '일반', 'D-16')).toEqual([]);
  });
});
