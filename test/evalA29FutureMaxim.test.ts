import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('큰 결실을 맺을 것입니다 같은 미래 격언도 A-29로 짚음', () => {
  it('"작은 노력이 쌓여 큰 결실을 맺을 것입니다"를 짚는다', () => {
    expect(hits('작은 노력이 쌓여 큰 결실을 맺을 것입니다.', 'A-29')).toEqual([
      '작은 노력이 쌓여 큰 결실을 맺을 것입니다',
    ]);
  });

  it('"작은 물방울이 모여 큰 바다를 이룰 것입니다"를 짚는다', () => {
    expect(hits('작은 물방울이 모여 큰 바다를 이룰 것입니다.', 'A-29')).toEqual([
      '작은 물방울이 모여 큰 바다를 이룰 것입니다',
    ]);
  });

  it('"작은 씨앗이 모여 큰 숲을 이룰 것이다"를 짚는다', () => {
    expect(hits('작은 씨앗이 모여 큰 숲을 이룰 것이다.', 'A-29')).toEqual([
      '작은 씨앗이 모여 큰 숲을 이룰 것이다',
    ]);
  });

  it('"작은 노력이 쌓여 큰 결실을 맺습니다"를 짚는다', () => {
    expect(hits('작은 노력이 쌓여 큰 결실을 맺습니다.', 'A-29')).toEqual([
      '작은 노력이 쌓여 큰 결실을 맺습니다',
    ]);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('작은 습관이 쌓여 큰 변화를 만들어 냅니다.', 'A-29')).toEqual([
      '작은 습관이 쌓여 큰 변화를 만들어 냅니다',
    ]);
  });

  it('과거형 사실 문장과 일상 문장은 짚지 않는다', () => {
    expect(hits('작은 노력이 쌓여 큰 결실을 맺었다.', 'A-29')).toEqual([]);
    expect(hits('작은 노력이 쌓여 습관이 되었다.', 'A-29')).toEqual([]);
    expect(hits('빗물이 모여 큰 웅덩이를 만들었다.', 'A-29')).toEqual([]);
  });
});
