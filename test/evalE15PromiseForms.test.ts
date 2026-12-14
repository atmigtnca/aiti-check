import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('기대해 보겠습니다 같은 다짐 종결도 E-15로 짚음', () => {
  it('"효과를 기대해 보겠습니다"를 짚는다', () => {
    expect(hits('이 정책의 효과를 기대해 보겠습니다.', '일반', 'E-15')).toHaveLength(1);
  });

  it('"효과를 기대하게 될 것입니다"·"기대하게 될 겁니다"를 짚는다', () => {
    expect(hits('효과를 기대하게 될 것입니다.', '일반', 'E-15')).toHaveLength(1);
    expect(hits('효과를 기대하게 될 겁니다.', '일반', 'E-15')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('효과를 기대할 수 있습니다.', '일반', 'E-15')).toHaveLength(1);
    expect(hits('효과를 기대합니다.', '일반', 'E-15')).toHaveLength(1);
    expect(hits('효과를 기대할 것입니다.', '일반', 'E-15')).toHaveLength(1);
  });

  it('기대하지 않는다 문장은 짚지 않는다', () => {
    expect(hits('효과를 기대하지 않습니다.', '일반', 'E-15')).toEqual([]);
  });
});
