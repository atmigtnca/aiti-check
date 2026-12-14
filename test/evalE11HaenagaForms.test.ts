import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('극대화해 나가겠습니다 같은 해 나가 종결도 E-11로 짚음', () => {
  it('"정부는 효과를 극대화해 나가겠습니다"를 짚는다', () => {
    expect(hits('정부는 효과를 극대화해 나가겠습니다.', '일반', 'E-11')).toHaveLength(1);
  });

  it('"기업은 디지털 전환을 가속화해 나가고 있다"와 "부처는 품질 수준을 제고해 나가고 있습니다"를 짚는다', () => {
    expect(hits('기업은 디지털 전환을 가속화해 나가고 있다.', '일반', 'E-11')).toHaveLength(1);
    expect(hits('부처는 품질 수준을 제고해 나가고 있습니다.', '보고서', 'E-11')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 기술은 혁신을 가속화하고 있다.', '일반', 'E-11')).toHaveLength(1);
    expect(hits('플랫폼이 이 정책을 확산시키고 있습니다.', '일반', 'E-11')).toHaveLength(1);
  });

  it('사실 문장과 메일에서는 짚지 않는다', () => {
    expect(hits('속도가 빨라지고 있다.', '일반', 'E-11')).toEqual([]);
    expect(hits('업무 효율을 극대화해 나가겠습니다.', '메일', 'E-11')).toEqual([]);
  });
});
