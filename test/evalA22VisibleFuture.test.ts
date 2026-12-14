import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('명확해 보일 것입니다 같은 미래형도 A-22로 짚음', () => {
  it('"결과는 명확해 보일 것입니다"를 짚는다', () => {
    expect(hits('결과는 명확해 보일 것입니다.', 'A-22')).toHaveLength(1);
  });

  it('"명확해 보일 겁니다"·"명확해 보일 거예요"와 "분명해 보일 것입니다"를 짚는다', () => {
    expect(hits('결과는 명확해 보일 겁니다.', 'A-22')).toHaveLength(1);
    expect(hits('결과는 명확해 보일 거예요.', 'A-22')).toHaveLength(1);
    expect(hits('판단은 분명해 보일 것입니다.', 'A-22')).toHaveLength(1);
    expect(hits('판단은 분명해 보일 것이다.', 'A-22')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('결과는 명확해 보입니다.', 'A-22')).toHaveLength(1);
    expect(hits('결과는 명확해집니다.', 'A-22')).toHaveLength(1);
    expect(hits('결과는 명확해질 것입니다.', 'A-22')).toHaveLength(1);
  });

  it('평가 술어가 없는 문장은 짚지 않는다', () => {
    expect(hits('결과는 더 좋아 보일 것입니다.', 'A-22')).toEqual([]);
    expect(hits('판단은 분명해 보이는 자료를 모았다.', 'A-22')).toEqual([]);
  });
});
