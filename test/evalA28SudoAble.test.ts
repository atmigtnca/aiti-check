import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('교육에만 그치지 않을 수도 있을 것입니다 같은 완곡형도 A-28로 짚음', () => {
  it('"교육에만 그치지 않을 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 사업은 교육에만 그치지 않을 수도 있을 것입니다.', 'A-28')).toHaveLength(1);
  });

  it('"지원하는 데 그치지 않을 수도 있을 겁니다"와 "단순 안내에 그치지 않을 수도 있을 거예요"를 짚는다', () => {
    expect(hits('이 사업은 지원하는 데 그치지 않을 수도 있을 겁니다.', 'A-28')).toHaveLength(1);
    expect(hits('이 사업은 단순 안내에 그치지 않을 수도 있을 거예요.', 'A-28')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 사업은 교육에만 그치지 않을 수 있을 것입니다.', 'A-28')).toHaveLength(1);
    expect(hits('이 사업은 교육에만 그치지 않겠습니다.', 'A-28')).toHaveLength(1);
  });

  it('평서 가능형과 긍정 종결은 짚지 않는다', () => {
    expect(hits('이 사업은 교육에만 그치지 않을 수 있습니다.', 'A-28')).toEqual([]);
    expect(hits('이 사업은 교육에만 그칠 것입니다.', 'A-28')).toEqual([]);
  });
});
