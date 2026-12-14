import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('작은 노력이 쌓여 큰 결실을 맺어 줄 것입니다 같은 융합형도 A-29로 짚음', () => {
  it('"작은 노력이 쌓여 큰 결실을 맺어 줄 것입니다"를 짚는다', () => {
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺어 줄 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"작은 노력이 쌓여 큰 결실을 맺어 줄 겁니다"를 짚는다', () => {
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺어 줄 겁니다.', 'A-29')).toHaveLength(2);
  });

  it('"작은 노력이 쌓여 큰 결실을 맺어 주었습니다"를 짚는다', () => {
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺어 주었습니다.', 'A-29')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 것입니다.', 'A-29')).toHaveLength(2);
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('작은 노력 격언 틀이 아닌 문장은 짚지 않는다', () => {
    expect(doubled('그는 큰 결실을 맺어 줄 것입니다.', 'A-29')).toEqual([]);
  });
});
