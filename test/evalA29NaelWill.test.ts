import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('만들어 낼 거예요 같은 미래 종결도 A-29로 짚음', () => {
  it('"노력이 모여 큰 변화를 만들어 낼 거예요"를 짚는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 거예요.', 'A-29')).toHaveLength(2);
  });

  it('"노력이 모여 큰 변화를 만들어 낼 겁니다"를 짚는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 겁니다.', 'A-29')).toHaveLength(2);
  });

  it('"함께하면 더 큰 미래를 만들어 낼 거예요"를 짚는다', () => {
    expect(doubled('함께하면 더 큰 미래를 만들어 낼 거예요.', 'A-29')).toHaveLength(2);
  });

  it('"함께하면 더 큰 미래를 만들어 낼 겁니다"를 짚는다', () => {
    expect(doubled('함께하면 더 큰 미래를 만들어 낼 겁니다.', 'A-29')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 것입니다.', 'A-29')).toHaveLength(2);
    expect(doubled('노력이 모여 큰 변화를 만들어 낼 수 있을 것입니다.', 'A-29')).toHaveLength(2);
  });

  it('과거형 사실 문장은 짚지 않는다', () => {
    expect(doubled('노력이 모여 큰 변화를 만들어 냈다.', 'A-29')).toEqual([]);
    expect(doubled('빗물이 모여 큰 웅덩이를 만들었다.', 'A-29')).toEqual([]);
  });
});
