import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string) => analyze(text).spans.map((span) => span.ruleId);

describe('"높은 완성도" 성과 호평 상투구', () => {
  it('높은 완성도로 구현했다는 호평을 A-40으로 짚는다', () => {
    expect(idsOf('이 팀은 대기질과 해양 환경을 동시에 관측하는 개념을 높은 완성도로 구현하고 호평을 받았다.')).toContain('A-40');
  });

  it('큰 호평을 보냈다는 표현을 A-40으로 짚는다', () => {
    expect(idsOf('해외 바이어들은 국내 기업의 기술에 큰 호평을 보냈다.')).toContain('A-40');
  });

  it('쾌거를 이루었다와 역대 최고 실적을 A-40으로 짚는다', () => {
    expect(idsOf('국내 스타트업은 300만 달러 규모의 공급 계약을 체결하는 쾌거를 이루었다.')).toContain('A-40');
    expect(idsOf('전년 대비 수출 상담 건수가 25% 이상 증가하며 역대 최고 실적을 달성했다.')).toContain('A-40');
  });

  it('완성도를 수치로 적은 문장과 보통의 평가는 A-40으로 짚지 않는다', () => {
    expect(idsOf('설문 응답자의 82%가 완성도를 높게 평가했다.')).not.toContain('A-40');
    expect(idsOf('심사위원들은 작품의 완성도를 두고 의견을 나눴다.')).not.toContain('A-40');
  });
});
