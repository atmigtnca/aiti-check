import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { PROMPT_CHAR_MAX } from '../src/prompt/compactPrompt';
import { fixItemsFrom, spanKey } from '../src/prompt/promptBuilder';
import { rewritePrompt } from '../src/prompt/rewritePrompt';

const PARAGRAPH =
  '인공지능 기술은 우리 사회에 매우 중요한 영향을 미치고 있다. 결론적으로 다양한 분야에서 혁신을 이끌어내고 있으며, 이는 앞으로도 지속될 것으로 보인다. ';
const LONG_TEXT = PARAGRAPH.repeat(250).slice(0, 20_000);

describe('긴 글의 고쳐 쓰기 프롬프트 길이', () => {
  const result = analyze(LONG_TEXT, '일반');
  const prompt = rewritePrompt(result);

  it('2만 자 AI 글에서도 프롬프트가 모델 문맥에 넣을 수 있는 3만 자를 넘지 않는다', () => {
    expect(result.text).toHaveLength(20_000);
    expect(result.spans.length).toBeGreaterThan(100);
    expect(prompt.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
  });

  it('묶은 프롬프트도 걸린 규칙과 문장 곳 수를 모두 담는다', () => {
    const items = fixItemsFrom(result);
    expect(prompt).toContain(`걸린 곳 ${items.length}곳`);
    for (const ruleId of new Set(result.spans.map((span) => span.ruleId))) {
      expect(prompt).toContain(`${ruleId} `);
    }
  });

  it('규칙마다 처방을 한 번만 적고 문장 예시로 어디를 고칠지 알린다', () => {
    const ruleNames = new Set(fixItemsFrom(result).map((item) => item.ruleName));
    expect(ruleNames.size).toBeGreaterThan(1);
    for (const ruleName of ruleNames) {
      expect(prompt.split(`${ruleName} —`).length - 1).toBe(1);
    }
    expect(prompt).toMatch(/문장 2, 4, 6, 8, 10 외 \d+곳/);
  });

  it('원문 안에 확인 절과 같은 문구가 있어도 원문을 자르지 않는다', () => {
    const text = `${LONG_TEXT}\n\n[출력 전 확인]`;
    const prompt = rewritePrompt(analyze(text, '일반'));
    expect(prompt.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(prompt.endsWith(analyze(text, '일반').text)).toBe(true);
  });

  it('길이 제한으로 묶어도 무시한 지적 수가 머리말에 남는다', () => {
    const ignored = new Set(result.spans.slice(0, 3).map(spanKey));
    const compact = rewritePrompt(result, { ignored });
    expect(compact.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(compact).toContain('무시로 뺀 지적 3개');
  });

  it('묶어도 원문·보존 규칙·출력 전 확인은 그대로 남는다', () => {
    expect(prompt).toContain('[지킬 것]');
    expect(prompt).toContain('[출력 전 확인]');
    expect(prompt).toContain(result.text);
    expect(prompt).toContain('고친 글만 출력하세요.');
  });
});
