import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('높일 수 있을 것입니다 같은 미래 가능형도 E-16으로 짚음', () => {
  it('"자동화를 통해 처리 속도를 높일 수 있을 것입니다"를 짚는다', () => {
    expect(hits('자동화를 통해 처리 속도를 높일 수 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('"줄일 수 있을 거예요"와 "만들 수 있을 것입니다"를 짚는다', () => {
    expect(hits('자료를 통해 오류를 줄일 수 있을 거예요.', 'E-16')).toHaveLength(1);
    expect(hits('데이터를 통해 보고서를 만들 수 있을 것입니다.', 'E-16')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('자동화를 통해 처리 속도를 높일 수 있게 될 겁니다.', 'E-16')).toHaveLength(1);
    expect(hits('자료를 통해 비용을 줄일 수 있습니다.', 'E-16')).toHaveLength(1);
  });

  it('효능 동사가 아닌 문장은 짚지 않는다', () => {
    expect(hits('자동화를 통해 처리 속도를 높일 수 있도록 교육을 마쳤다.', 'E-16')).toEqual([]);
    expect(hits('이 방식을 통해 결과를 볼 수 있을 것입니다.', 'E-16')).toEqual([]);
  });
});
