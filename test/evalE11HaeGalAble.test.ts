import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('고도화해 갈 수 있을 것입니다 같은 해 갈 가능형도 E-11로 짚음', () => {
  it('"혁신을 극대화해 갈 수 있을 것입니다"를 짚는다', () => {
    expect(hits('혁신을 극대화해 갈 수 있을 것입니다.', '일반', 'E-11')).toHaveLength(1);
  });

  it('"과정을 가속화해 나갈 수 있을 것입니다"와 "수준을 제고해 갈 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('과정을 가속화해 나갈 수 있을 것입니다.', '일반', 'E-11')).toHaveLength(1);
    expect(hits('수준을 제고해 갈 수도 있을 것입니다.', '일반', 'E-11')).toHaveLength(1);
  });

  it('"효율을 증폭해 나갈 수 있을 겁니다"를 짚는다', () => {
    expect(hits('효율을 증폭해 나갈 수 있을 겁니다.', '일반', 'E-11')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 기술을 고도화해 갈 것입니다.', '일반', 'E-11')).toHaveLength(1);
    expect(hits('과정을 가속화해 갈 계획입니다.', '일반', 'E-11')).toHaveLength(1);
  });

  it('사실 문장과 메일에서는 짚지 않는다', () => {
    expect(hits('속도가 빨라지고 있다.', '일반', 'E-11')).toEqual([]);
    expect(hits('업무 효율을 고도화해 갈 수 있을 것입니다.', '메일', 'E-11')).toEqual([]);
  });
});
