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

  it('의미 변경 종류마다 보존 규칙과 출력 전 확인을 담는다', () => {
    const prompt = rewritePrompt(analyze(TEXT, '일반'));
    for (const word of ['숫자', '인용', '존댓말·반말', '문장 수와 순서', '원문에 없는 사실', '[출력 전 확인]', '문장 순서와 말투']) {
      expect(prompt).toContain(word);
    }
  });

  it('다른 대상·강도를 넘기고, 무시한 항목은 지시에서 뺀다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    const span = result.spans[0];
    const prompt = rewritePrompt(result, { target: 'Claude', intensity: '가볍게', ignored: new Set([spanKey(span)]) });
    expect(prompt).toContain('강도: 가볍게');
    expect(prompt).not.toContain(`${span.ruleId} ${span.name}`);
  });

  it('무시한 지적이 있으면 프롬프트에 그 수를 밝힌다', () => {
    const result = analyze(TEXT, '일반');
    const ignored = new Set(result.spans.slice(0, 2).map(spanKey));
    const prompt = rewritePrompt(result, { ignored });
    expect(prompt).toContain('무시로 뺀 지적 2개');
    expect(prompt.indexOf('무시로 뺀 지적')).toBeLessThan(prompt.indexOf('[고칠 곳]'));
  });

  it('무시한 지적이 없으면 무시 수를 밝히지 않는다', () => {
    const prompt = rewritePrompt(analyze(TEXT, '일반'));
    expect(prompt).not.toContain('무시로 뺀 지적');
  });

  it('모두 무시하면 빈 목록 안내와 함께 무시 수를 밝힌다', () => {
    const result = analyze(TEXT, '일반');
    const prompt = rewritePrompt(result, { ignored: new Set(result.spans.map(spanKey)) });
    expect(prompt).toContain('[고칠 곳] 문장별로 표시된 곳이 없습니다.');
    expect(prompt).toContain(`무시로 뺀 지적 ${result.spans.length}개`);
  });

  it('분석에 없는 무시 키는 세지 않는다', () => {
    const result = analyze(TEXT, '일반');
    const ignored = new Set([spanKey(result.spans[0]), 'X-99:0:1']);
    expect(rewritePrompt(result, { ignored })).toContain('무시로 뺀 지적 1개');
  });
});
