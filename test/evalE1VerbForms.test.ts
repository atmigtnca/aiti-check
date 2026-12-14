import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === 'E-1')
    .map((span) => span.text);
}

describe('E-1 도움·영향 주장의 활용형 종결', () => {
  it('도움이 되겠습니다 종결도 E-1로 짚는다', () => {
    expect(hits('꾸준한 기록은 실력을 키우는 데 도움이 되겠습니다.')).toHaveLength(1);
  });

  it('도움이 되겠어요 종결도 E-1로 짚는다', () => {
    expect(hits('꾸준한 기록은 실력을 키우는 데 도움이 되겠어요.')).toHaveLength(1);
  });

  it('도움이 되겠네요 종결도 E-1로 짚는다', () => {
    expect(hits('꾸준한 기록은 실력을 키우는 데 도움이 되겠네요.')).toHaveLength(1);
  });

  it('영향을 미쳐요 축약 종결도 E-1로 짚는다', () => {
    expect(hits('이 자료는 학생들의 학습에 영향을 미쳐요.')).toHaveLength(1);
  });

  it('영향을 줘요 종결도 E-1로 짚는다', () => {
    expect(hits('이 자료는 학생들의 학습에 영향을 줘요.')).toHaveLength(1);
  });

  it('영향을 줄 거예요 미래형도 E-1로 짚는다', () => {
    expect(hits('이 자료는 학생들의 학습에 영향을 줄 거예요.')).toHaveLength(1);
  });

  it('효과가 커요 종결도 E-1로 짚는다', () => {
    expect(hits('이 방법은 학생들의 학습에 효과가 커요.')).toHaveLength(1);
  });

  it('도움이 될 수 있다는 완곡한 가능형은 종전대로 짚지 않는다', () => {
    expect(hits('꾸준한 기록은 실력을 키우는 데 도움이 될 수 있다.')).toEqual([]);
  });

  it('영향 없이 미쳐만 쓴 문장은 짚지 않는다', () => {
    expect(hits('그는 피로가 쌓여 미쳐버릴 지경이었다.')).toEqual([]);
  });

  it('효과가 있었다는 서술은 종전대로 짚지 않는다', () => {
    expect(hits('이 방법은 학생들의 학습에 효과가 있었다.')).toEqual([]);
  });
});
