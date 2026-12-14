import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('변화를 가져올 수 있습니다 같은 가능형도 E-9로 짚음', () => {
  it('"이 변화가 큰 변화를 가져올 수 있습니다"를 짚는다', () => {
    expect(hits('이 변화가 큰 변화를 가져올 수 있습니다. 새 흐름이 산업 전반에 변화를 가져올 수 있습니다.', 'E-9')).toHaveLength(2);
  });

  it('"가져올 수 있을 것입니다"를 짚는다', () => {
    expect(hits('이 변화가 큰 변화를 가져올 수 있을 것입니다. 새 흐름이 산업 전반에 변화를 가져올 수 있을 것입니다.', 'E-9')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('비용 증가로 이어질 수 있다. 인원 감소로 이어질 수 있다.', 'E-9')).toHaveLength(2);
    expect(hits('새 장비는 현장의 부담을 가져올 것으로 보입니다. 새 제도는 큰 변화를 가져올 것으로 보입니다.', 'E-9')).toHaveLength(2);
  });

  it('전망 없는 사실 문장은 짚지 않는다', () => {
    expect(hits('그는 보고서에 큰 변화를 가져왔다. 그녀는 회의에 자료를 가져왔다.', 'E-9')).toEqual([]);
  });
});
