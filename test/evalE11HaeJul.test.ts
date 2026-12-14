import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('고도화를 해 줄 것입니다 같은 융합형도 E-11로 짚음', () => {
  it('"이 회사는 기술을 고도화해 줄 것입니다"를 짚는다', () => {
    expect(hits('이 회사는 기술을 고도화해 줄 것입니다.', 'E-11')).toHaveLength(1);
  });

  it('"이 과정은 가속화를 해 줄 수 있을 것입니다"와 "이 서비스는 효율을 제고해 주고 있습니다"를 짚는다', () => {
    expect(hits('이 과정은 가속화를 해 줄 수 있을 것입니다.', 'E-11')).toHaveLength(1);
    expect(hits('이 서비스는 효율을 제고해 주고 있습니다.', 'E-11')).toHaveLength(1);
  });

  it('"소리의 증폭을 해 줄 겁니다"를 짚는다', () => {
    expect(hits('이 장치는 소리의 증폭을 해 줄 겁니다.', 'E-11')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 회사는 기술을 고도화해 갈 것입니다.', 'E-11')).toHaveLength(1);
    expect(hits('이 서비스는 효율을 제고하고 있습니다.', 'E-11')).toHaveLength(1);
  });

  it('추상 변화 동사가 아닌 해 줄 종결은 짚지 않는다', () => {
    expect(hits('이 회사는 캠페인을 해 줄 것입니다.', 'E-11')).toEqual([]);
    expect(hits('이 서비스는 자료를 정리해 줄 것입니다.', 'E-11')).toEqual([]);
  });
});
