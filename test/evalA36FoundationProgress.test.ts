import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('토대·바탕 마련 진행·예고도 A-36으로 짚음', () => {
  it('"토대를 마련해 나가겠습니다"를 짚는다', () => {
    expect(hits('우리 회사는 디지털 전환의 토대를 마련해 나가겠습니다.', 'A-36')).toHaveLength(1);
  });

  it('"토대를 마련해 나가고 있다"를 짚는다', () => {
    expect(hits('이 사업은 지역 경제의 토대를 마련해 나가고 있다.', 'A-36')).toHaveLength(1);
  });

  it('"방안을 마련해 나가고 있습니다"를 짚는다', () => {
    expect(hits('시에서는 시민 참여의 방안을 마련해 나가고 있습니다.', 'A-36')).toHaveLength(1);
  });

  it('"제도를 마련해 나가고 있다"를 짚는다', () => {
    expect(hits('당국은 소비자 보호 제도를 마련해 나가고 있다.', 'A-36')).toHaveLength(1);
  });

  it('"토대를 마련할 계획이다"를 짚는다', () => {
    expect(hits('내년도에는 산업 육성의 토대를 마련할 계획이다.', 'A-36')).toHaveLength(1);
  });

  it('"토대를 마련하고자 한다"를 짚는다', () => {
    expect(hits('연구 지원의 토대를 마련하고자 한다.', 'A-36')).toHaveLength(1);
  });

  it('"바탕을 마련해 나가겠습니다"를 짚는다', () => {
    expect(hits('우리 기관은 협력의 바탕을 마련해 나가겠습니다.', 'A-36')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('시는 주택 공급의 방안을 마련해 나가겠습니다.', 'A-36')).toHaveLength(1);
    expect(hits('우리 모두 안전한 대한민국을 만들어 나가겠습니다.', 'A-36')).toHaveLength(1);
  });

  it('이미 마련한 일이나 마련된 상태는 짚지 않는다', () => {
    expect(hits('지난해 센터는 입주 기업의 토대를 마련했다.', 'A-36')).toEqual([]);
    expect(hits('창업 지원의 토대가 마련되어 있다.', 'A-36')).toEqual([]);
    expect(hits('작년 3월 주민센터는 회의실 대여 절차를 마련했다.', 'A-36')).toEqual([]);
  });
});
