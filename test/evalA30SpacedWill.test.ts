import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('띄어 쓴 될 전망도 A-30으로 짚음', () => {
  it('"도움이 될 것으로 기대된다"를 짚는다', () => {
    expect(hits('새 장비가 현장의 부담을 줄이는 데 도움이 될 것으로 기대된다.', 'A-30')).toHaveLength(1);
  });

  it('"도움이 될 것으로 전망된다"를 짚는다', () => {
    expect(hits('조치가 에너지 비용을 낮추는 데 도움이 될 것으로 전망된다.', 'A-30')).toHaveLength(1);
  });

  it('"개발이 될 것으로 예상된다"를 짚는다', () => {
    expect(hits('로봇 도입이 현장 인력의 부담을 덜어 주는 개발이 될 것으로 예상된다.', 'A-30')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('기여할 것으로 기대됩니다.', 'A-30')).toHaveLength(1);
    expect(hits('이번 대책은 수출 회복에 효과가 있을 것으로 기대된다.', 'A-30')).toHaveLength(1);
  });

  it('전망 어간이 아닌 문장은 짚지 않는다', () => {
    expect(hits('수출이 늘어날 것으로 전망된다.', 'A-30')).toEqual([]);
    expect(hits('효과가 있을 것으로 보인다.', 'A-30')).toEqual([]);
    expect(hits('공사가 다음 달에 시작할 것으로 알려졌다.', 'A-30')).toEqual([]);
    expect(hits('내일 비가 올 것으로 예상된다.', 'A-30')).toEqual([]);
  });
});
