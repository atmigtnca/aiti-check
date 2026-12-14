import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function doubled(text: string, ruleId: string): string[] {
  return hits(`${text} ${text}`, ruleId);
}

describe('노력이 모여 큰 변화를 만들어 낼 수 있을 것입니다 같은 미래 가능형도 A-29로 짚음', () => {
  it('"노력이 모여 큰 변화를 만들어 낼 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께하면 더 큰 미래를 만들어 낼 수 있을 것입니다"와 "함께하면 나은 미래를 만들어 갈 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('함께하면 더 큰 미래를 만들어 낼 수 있을 것입니다.', 'A-29')).toHaveLength(2);
    expect(doubled('함께하면 나은 미래를 만들어 갈 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께하면 더 큰 미래를 만들어 낼 수 있을 거예요"를 짚는다', () => {
    expect(doubled('함께하면 더 큰 미래를 만들어 낼 수 있을 거예요.', 'A-29')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 수 있습니다.', 'A-29')).toHaveLength(2);
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('과거형 문장은 짚지 않는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 수 있었습니다.', 'A-29')).toEqual([]);
  });
});
