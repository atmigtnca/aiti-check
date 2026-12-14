import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('토대가 되어 가고 있습니다 같은 진행형도 A-35로 짚음', () => {
  it('"이 사업은 도시의 토대가 되어 가고 있습니다"를 짚는다', () => {
    expect(hits('이 사업은 도시의 토대가 되어 가고 있습니다.', 'A-35')).toHaveLength(1);
  });

  it('"이 경험은 학생의 밑거름이 되어 있을 것입니다"와 "멘토링은 학생들의 디딤돌이 돼 가고 있습니다"를 짚는다', () => {
    expect(hits('이 경험은 학생의 밑거름이 되어 있을 것입니다.', 'A-35')).toHaveLength(1);
    expect(hits('멘토링은 학생들의 디딤돌이 돼 가고 있습니다.', 'A-35')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 사업은 도시의 토대가 될 것입니다.', 'A-35')).toHaveLength(1);
    expect(hits('이 경험은 학생의 밑거름이 되어 주고 있습니다.', 'A-35')).toHaveLength(1);
  });

  it('과거 사실 문장은 짚지 않는다', () => {
    expect(hits('이 다리는 도시의 토대가 되었습니다.', 'A-35')).toEqual([]);
  });

  it('인용 문장은 짚지 않는다', () => {
    expect(hits('그는 이 사업이 토대가 되어 가고 있다고 말했다.', 'A-35')).toEqual([]);
  });
});
