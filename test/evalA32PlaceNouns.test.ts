import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('바로 이 자리에 있다 같은 장소 지시도 A-32로 짚음', () => {
  it('"의미는 바로 여기 있다"를 짚는다', () => {
    expect(hits('의미는 바로 여기 있다.', 'A-32')).toEqual(['의미는 바로 여기']);
  });

  it('"가치는 바로 이 자리에 있다"를 짚는다', () => {
    expect(hits('가치는 바로 이 자리에 있다.', 'A-32')).toEqual(['가치는 바로 이 자리에']);
  });

  it('"의의는 바로 이 지점에 있다"를 짚는다', () => {
    expect(hits('의의는 바로 이 지점에 있다.', 'A-32')).toEqual(['의의는 바로 이 지점에']);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('여행이 주는 의미는 바로 여기에 있습니다.', 'A-32')).toEqual([
      '의미는 바로 여기에',
    ]);
    expect(hits('의미는 바로 이곳에 있습니다.', 'A-32')).toEqual(['의미는 바로 이곳에']);
  });

  it('장소가 아닌 문장은 짚지 않는다', () => {
    expect(hits('의의는 바로 현장에 있었다. 현장 담당자가 줄을 당겼다.', 'A-32')).toEqual([]);
    expect(hits('가치가 바로 드러난 사례는 드물었다.', 'A-32')).toEqual([]);
    expect(hits('의미는 바로 이 순간에 있다.', 'A-32')).toEqual([]);
  });
});
