import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('호평이 이어질 수도 있을 것입니다 같은 완곡 미래형도 A-40·A-29로 짚음', () => {
  it('"호평이 이어질 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('호평이 이어질 수도 있을 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"호평이 이어질 수도 있을 겁니다"를 짚는다', () => {
    expect(doubled('호평이 이어질 수도 있을 겁니다.', 'A-40')).toHaveLength(2);
  });

  it('"쾌거를 이룰 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('쾌거를 이룰 수도 있을 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"작은 노력이 쌓여 큰 결실을 맺을 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 수도 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께하면 더 큰 미래를 만들어 낼 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('함께하면 더 큰 미래를 만들어 낼 수도 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"노력은 홍보에 그치지 않을 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('노력은 홍보에 그치지 않을 수 있을 것입니다.', 'A-28')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('호평이 이어질 수 있을 것입니다.', 'A-40')).toHaveLength(2);
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('현재형 완곡은 짚지 않는다', () => {
    expect(doubled('호평이 이어질 수도 있습니다.', 'A-40')).toEqual([]);
    expect(doubled('호평이 이어질 수 있다.', 'A-40')).toEqual([]);
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 수도 있습니다.', 'A-29')).toEqual([]);
  });
});
