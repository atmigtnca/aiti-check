import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('의미가 있을 겁니다 같은 미래 의미 전망 종결도 E-8로 짚음', () => {
  it('"의미가 있을 겁니다"를 짚는다', () => {
    expect(hits('이번 평가는 의미가 있을 겁니다.', 'E-8')).toHaveLength(1);
  });

  it('"의미가 있을 거예요"를 짚는다', () => {
    expect(hits('이 기록은 의미가 있을 거예요.', 'E-8')).toHaveLength(1);
  });

  it('"시사하는 바가 클 겁니다"를 짚는다', () => {
    expect(hits('이 결과는 시사하는 바가 클 겁니다.', 'E-8')).toHaveLength(1);
  });

  it('"시사하는 바가 클 거예요"를 짚는다', () => {
    expect(hits('이 결과는 시사하는 바가 클 거예요.', 'E-8')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이번 평가는 의미가 있을 것입니다.', 'E-8')).toHaveLength(1);
    expect(hits('이 결과는 시사하는 바가 클 것이다.', 'E-8')).toHaveLength(1);
    expect(hits('이 결과는 시사하는 바가 큽니다.', 'E-8')).toHaveLength(1);
  });

  it('완곡한 가능형과 사실 문장은 짚지 않는다', () => {
    expect(hits('이번 평가는 의미가 있을 수 있다.', 'E-8')).toEqual([]);
    expect(hits('자료를 확인하면 의미가 있다.', 'E-8')).toEqual([]);
  });
});
