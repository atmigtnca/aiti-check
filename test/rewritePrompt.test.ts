import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { spanKey } from '../src/prompt/promptBuilder';
import { rewritePrompt } from '../src/prompt/rewritePrompt';

const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다.';

describe('분석 결과에서 바로 만드는 프롬프트', () => {
  it('대상과 강도를 지정하지 않으면 ChatGPT·보통으로 만든다', () => {
    const result = analyze(TEXT, '일반');
    const prompt = rewritePrompt(result);
    expect(prompt).toContain('강도: 보통');
    expect(prompt).toContain(result.text);
    expect(prompt).toContain('결론적으로');
  });

  it('다른 대상·강도를 넘기고, 무시한 항목은 지시에서 뺀다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    const span = result.spans[0];
    const prompt = rewritePrompt(result, { target: 'Claude', intensity: '가볍게', ignored: new Set([spanKey(span)]) });
    expect(prompt).toContain('강도: 가볍게');
    expect(prompt).not.toContain(`${span.ruleId} ${span.name}`);
  });
});
