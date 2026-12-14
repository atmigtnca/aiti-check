import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function doubled(text: string, ruleId: string): string[] {
  return hits(`${text} ${text}`, ruleId);
}

describe('늘리는 데 기여하겠습니다 같은 다짐 종결도 A-26으로 짚음', () => {
  it('"일자리를 늘리는 데 기여하겠습니다"를 짚는다', () => {
    expect(doubled('이번 사업은 일자리를 늘리는 데 기여하겠습니다.', 'A-26')).toHaveLength(2);
  });

  it('"생산성을 높이는 데 기여하겠습니다"와 "기여하겠어요"를 짚는다', () => {
    expect(doubled('이번 투자는 생산성을 높이는 데 기여하겠습니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이번 조치는 비용을 줄이는 데 기여하겠어요.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이번 캠페인은 브랜드 인지도를 높이는 데 기여했습니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이번 사업은 일자리를 늘리는 데 기여할 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"는 데" 틀이 없는 다짐은 짚지 않는다', () => {
    expect(doubled('우리 부서는 지역 행사에 최선을 다해 기여하겠습니다.', 'A-26')).toEqual([]);
  });
});
