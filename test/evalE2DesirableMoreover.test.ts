import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('무엇보다도 바람직합니다 같은 부풀리기도 E-2로 짚음', () => {
  it('"무엇보다도 바람직합니다"를 짚는다', () => {
    expect(hits('무엇보다도 바람직합니다.', 'E-2')).toHaveLength(1);
  });

  it('"무엇보다도 바람직하다"를 짚는다', () => {
    expect(hits('이것은 무엇보다도 바람직하다.', 'E-2')).toHaveLength(1);
  });

  it('"무엇보다 바람직합니다"를 짚는다', () => {
    expect(hits('무엇보다 바람직합니다.', 'E-2')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('무엇보다도 중요합니다.', 'E-2')).toHaveLength(1);
    expect(hits('이것은 무엇보다 필요합니다.', 'E-2')).toHaveLength(1);
  });

  it('무엇보다가 없는 사실 문장은 짚지 않는다', () => {
    expect(hits('이 결과가 바람직하다고 본다.', 'E-2')).toEqual([]);
    expect(hits('무엇보다도 그는 일찍 도착했다.', 'E-2')).toEqual([]);
  });
});
