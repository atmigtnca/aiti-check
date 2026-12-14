import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('토대가 되어 갈 것입니다 같은 미래형도 A-35로 짚음', () => {
  it('"이 사업은 도시의 초석이 되어 갈 것입니다"를 짚는다', () => {
    expect(hits('이 사업은 도시의 초석이 되어 갈 것입니다.', 'A-35')).toHaveLength(1);
  });

  it('"이 노력은 미래의 토대가 되어 갈 겁니다"와 "이 사업은 지역 발전의 밑거름이 되어 갈 거예요"를 짚는다', () => {
    expect(hits('이 노력은 미래의 토대가 되어 갈 겁니다.', 'A-35')).toHaveLength(1);
    expect(hits('이 사업은 지역 발전의 밑거름이 되어 갈 거예요.', 'A-35')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 사업은 도시의 토대가 되어 가고 있습니다.', 'A-35')).toHaveLength(1);
    expect(hits('이 사업은 도시의 토대가 될 것입니다.', 'A-35')).toHaveLength(1);
  });

  it('과거 사실 문장은 짚지 않는다', () => {
    expect(hits('이 사업은 도시의 토대가 되었습니다.', 'A-35')).toEqual([]);
  });
});
