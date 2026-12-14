import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('깊은 울림을 남길 수 있을 것입니다 같은 미래형도 K-6으로 짚음', () => {
  it('"깊은 울림을 남길 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('깊은 울림을 남길 수 있을 것입니다.', 'K-6')).toHaveLength(2);
  });

  it('"깊은 울림을 남길 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('깊은 울림을 남길 수 있을 겁니다.', 'K-6')).toHaveLength(2);
  });

  it('"깊은 울림을 남길 수 있을 거예요"를 짚는다', () => {
    expect(doubled('깊은 울림을 남길 수 있을 거예요.', 'K-6')).toHaveLength(2);
  });

  it('"깊은 울림을 남길 수 있습니다"를 짚는다', () => {
    expect(doubled('깊은 울림을 남길 수 있습니다.', 'K-6')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('깊은 울림을 남길 것입니다.', 'K-6')).toHaveLength(2);
    expect(doubled('깊은 울림을 줄 수 있을 것입니다.', 'K-6')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('깊은 생각에 남길 말을 적어 두었습니다.', 'K-6')).toEqual([]);
  });
});
