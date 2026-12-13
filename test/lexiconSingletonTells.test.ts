import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string, genre?: Parameters<typeof analyze>[1]): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('한 번만 쓴 완곡 꼬리와 의존 은유', () => {
  it('판단을 유보하는 "할 수 있다"를 한 번만 쓴 글은 짚지 않는다', () => {
    expect(hits('상대적인 가치라고 할 수 있다.', 'WEB-078')).toEqual([]);
    expect(hits('어느 정도 성공했다고 볼 수 있습니다.', 'WEB-078')).toEqual([]);
  });

  it('"할 수 있다" 꼬리가 두 번 나오면 두 곳 모두 짚는다', () => {
    expect(hits('이는 대표적인 사례라고 할 수 있습니다. 이 방식은 효과적이라고 할 수 있습니다.', 'WEB-078')).toEqual([
      '라고 할 수 있습니다',
      '이라고 할 수 있습니다',
    ]);
  });

  it('"에 기댄" 은유를 한 번만 쓴 메일은 짚지 않는다', () => {
    expect(hits('익명성에 기댄 폭력에 대해서는 원칙적으로 실형이 선고되도록 하겠습니다.', 'INJ-14', '메일')).toEqual([]);
  });

  it('"에 기댄" 은유가 두 번 나오면 두 곳 모두 짚는다', () => {
    expect(hits('익명성에 기댄 폭력이 늘었다. 권위에 기댄 판결이 이어졌다.', 'INJ-14', '메일')).toHaveLength(2);
  });
});
