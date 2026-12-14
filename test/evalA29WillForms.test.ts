import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('노력은 결코 배신하지 않을 것입니다 같은 미래형도 A-29로 짚음', () => {
  it('"노력은 결코 배신하지 않을 것입니다"를 짚는다', () => {
    expect(doubled('노력은 결코 배신하지 않을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"성실함은 결코 배신하지 않을 겁니다"를 짚는다', () => {
    expect(doubled('성실함은 결코 배신하지 않을 겁니다.', 'A-29')).toHaveLength(2);
  });

  it('"땀은 배신하지 않을 거예요"를 짚는다', () => {
    expect(doubled('땀은 배신하지 않을 거예요.', 'A-29')).toHaveLength(2);
  });

  it('"노력은 결코 배신하지 않을 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('노력은 결코 배신하지 않을 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아갈 것입니다"를 짚는다', () => {
    expect(doubled('함께 나아갈 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아갈 겁니다"를 짚는다', () => {
    expect(doubled('함께 나아갈 겁니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아갈 거예요"를 짚는다', () => {
    expect(doubled('함께 나아갈 거예요.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아갈 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('함께 나아갈 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아가겠습니다"를 짚는다', () => {
    expect(doubled('함께 나아가겠습니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아가 보겠습니다"를 짚는다', () => {
    expect(doubled('함께 나아가 보겠습니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께하면 더 나은 미래를 만들어 갈 것입니다"를 짚는다', () => {
    expect(doubled('함께하면 더 나은 미래를 만들어 갈 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께 나아갑시다"를 짚는다', () => {
    expect(doubled('함께 나아갑시다.', 'A-29')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('노력은 결코 배신하지 않는다.', 'A-29')).toHaveLength(2);
    expect(doubled('작은 노력이 쌓여 큰 결실을 맺을 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('노력은 결코 배신하지 않았다.', 'A-29')).toEqual([]);
    expect(doubled('함께 나아갔습니다.', 'A-29')).toEqual([]);
    expect(doubled('함께하면 더 나은 미래를 만들어 갔습니다.', 'A-29')).toEqual([]);
  });
});
