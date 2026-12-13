import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { fixItemsFrom } from '../src/prompt/promptBuilder';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_PROSE } from './qualityCorpus';

describe('겹친 지적의 표현을 프롬프트에 적는다', () => {
  it('한 자리를 두 규칙이 짚으면 두 표현을 모두 따옴표 지시에 적는다', () => {
    const text = '인공지능 기술은 우리 사회에 매우 중요한 영향을 미치고 있다.';
    const result = analyze(text, '일반');
    const items = fixItemsFrom(result);
    const overlapped = items.find((item) => item.ruleName.includes('E-1'));
    expect(overlapped?.expression).toBe('매우 중요한 영향을 미치 / 영향을 미치');
    expect(rewritePrompt(result)).toContain('"매우 중요한 영향을 미치 / 영향을 미치" (');
  });

  it('표현이 같은 겹침은 따옴표 지시에 한 번만 적는다', () => {
    const text = AI_PROSE.find((sample) => sample.includes('기술적 안정성과 전략적 함의가 크다.'))!;
    const result = analyze(text, '일반');
    const items = fixItemsFrom(result);
    const overlapped = items.find((item) => item.ruleName.includes('F-5') && item.ruleName.includes('E-6'));
    expect(overlapped?.expression).toBe('전략적 함의가');
  });
});
