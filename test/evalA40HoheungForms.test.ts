import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('호응이 이어질 것입니다 같은 호평형도 A-40으로 짚음', () => {
  it('"호응이 이어질 것입니다"를 짚는다', () => {
    expect(doubled('호응이 이어질 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"열렬한 호응이 이어질 겁니다"를 짚는다', () => {
    expect(doubled('열렬한 호응이 이어질 겁니다.', 'A-40')).toHaveLength(2);
  });

  it('"호평이 끊이지 않을 것입니다"를 짚는다', () => {
    expect(doubled('호평이 끊이지 않을 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('"호평이 끊이지 않을 겁니다"를 짚는다', () => {
    expect(doubled('호평이 끊이지 않을 겁니다.', 'A-40')).toHaveLength(2);
  });

  it('"호응이 끊이지 않을 거예요"를 짚는다', () => {
    expect(doubled('호응이 끊이지 않을 거예요.', 'A-40')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('호평이 이어질 것입니다.', 'A-40')).toHaveLength(2);
    expect(doubled('찬사가 이어질 것입니다.', 'A-40')).toHaveLength(2);
  });

  it('과거형과 박수 명사는 짚지 않는다', () => {
    expect(doubled('호평이 끊이지 않았습니다.', 'A-40')).toEqual([]);
    expect(doubled('박수가 쏟아질 것입니다.', 'A-40')).toEqual([]);
  });
});
