import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('노력은 결코 헛되지 않을 것입니다 같은 헛되지 않형도 A-29로 짚음', () => {
  it('"노력은 결코 헛되지 않을 것입니다"를 짚는다', () => {
    expect(doubled('노력은 결코 헛되지 않을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('"노력은 결코 헛되지 않습니다"를 짚는다', () => {
    expect(doubled('노력은 결코 헛되지 않습니다.', 'A-29')).toHaveLength(2);
  });

  it('"성실함은 결코 헛되지 않을 겁니다"를 짚는다', () => {
    expect(doubled('성실함은 결코 헛되지 않을 겁니다.', 'A-29')).toHaveLength(2);
  });

  it('"땀은 결코 헛되지 않을 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('땀은 결코 헛되지 않을 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('노력은 결코 배신하지 않을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('여러분이 흘리는 땀이 헛되지 않도록 최선을 다하겠습니다.', 'A-29')).toEqual([]);
    expect(doubled('그 노력이 헛되지 않았습니다.', 'A-29')).toEqual([]);
  });
});
