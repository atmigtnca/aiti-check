import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('가속화될 것입니다 같은 미래형도 E-11로 짚음', () => {
  it('"가속화될 것입니다"와 "극대화될 겁니다"를 짚는다', () => {
    expect(hits('디지털 전환은 더욱 가속화될 것입니다.', 'E-11')).toHaveLength(1);
    expect(hits('경쟁은 앞으로 더욱 극대화될 겁니다.', 'E-11')).toHaveLength(1);
  });

  it('"제고될 것입니다"를 짚는다', () => {
    expect(hits('행정 절차는 이번 개편으로 제고될 것입니다.', 'E-11')).toHaveLength(1);
  });

  it('"확산시키고 있습니다"와 "확산시키고 있다"를 짚는다', () => {
    expect(hits('플랫폼이 이 정책을 확산시키고 있습니다.', 'E-11')).toHaveLength(1);
    expect(hits('업체들이 이 방식을 확산시키고 있다.', 'E-11')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 조치는 업무 효율을 제고할 수 있을 것입니다.', 'E-11')).toHaveLength(1);
    expect(hits('이 기술은 혁신을 가속화하고 있다.', 'E-11')).toHaveLength(1);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(hits('속도가 빨라지고 있다.', 'E-11')).toEqual([]);
    expect(hits('소식이 전국에 퍼졌다.', 'E-11')).toEqual([]);
    expect(hits('효율이 좋아지고 있다.', 'E-11')).toEqual([]);
  });
});
