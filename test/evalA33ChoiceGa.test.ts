import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('더 이상 선택지가 아닙니다 같은 형태도 A-33으로 짚음', () => {
  it('"더 이상 선택지가 아닙니다"를 짚는다', () => {
    expect(hits('더 이상 선택지가 아닙니다.', 'A-33')).toEqual(['더 이상 선택지가 아닙니다']);
  });

  it('"이제는 선택지가 아니다"를 짚는다', () => {
    expect(hits('이제는 선택지가 아니다.', 'A-33')).toEqual(['이제는 선택지가 아니다']);
  });

  it('"디지털 전환은 더 이상 선택지가 아닌 과제입니다"를 짚는다', () => {
    expect(hits('디지털 전환은 더 이상 선택지가 아닌 과제입니다.', 'A-33')).toEqual([
      '더 이상 선택지가 아닌',
    ]);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('재택근무는 더 이상 선택 사항이 아닙니다.', 'A-33')).toEqual([
      '더 이상 선택 사항이 아닙니다',
    ]);
    expect(hits('디지털 전환은 더 이상 선택이 아닌 생존을 위한 과제입니다.', 'A-33')).toEqual([
      '더 이상 선택이 아닌',
    ]);
  });

  it('필수를 잇는 문장과 일상 문장은 짚지 않는다', () => {
    expect(hits('데이터는 더 이상 선택지가 아닌 필수 과제입니다.', 'A-33')).toEqual([]);
    expect(hits('선택지가 많아진 탓에 결정이 늦어졌다.', 'A-33')).toEqual([]);
  });
});
