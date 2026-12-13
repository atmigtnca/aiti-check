import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { fixGroups, fixItemsFrom, spanKey } from '../src/prompt/promptBuilder';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_BLOG_PROSE, AI_PROSE, HUMAN_PROSE } from './qualityCorpus';

describe('고쳐 쓰기 프롬프트가 검사 결과를 빠짐없이 반영한다', () => {
  it('AI 표본마다 걸린 표현을 표현 단위 지시로 담는다', () => {
    for (const text of AI_PROSE) {
      const result = analyze(text);
      const prompt = rewritePrompt(result);
      for (const item of fixItemsFrom(result)) expect(prompt).toContain(`"${item.expression}" (${item.ruleName})`);
    }
  });

  it('고칠 문장마다 그 문장 원문을 한 번씩 그대로 보여 준다', () => {
    for (const text of AI_PROSE) {
      const result = analyze(text);
      const prompt = rewritePrompt(result);
      for (const group of fixGroups(fixItemsFrom(result))) {
        expect(prompt).toContain(`문장 ${group.sentence} — "${group.sentenceText}"`);
        expect(prompt.split(`문장 ${group.sentence} — `)).toHaveLength(2);
      }
    }
  });

  it('AI 표본의 문서 경고를 모두 담는다', () => {
    const warned = AI_PROSE.map((text) => analyze(text)).filter((result) => result.warnings.length > 0);
    expect(warned.length).toBeGreaterThan(0);
    for (const result of warned) {
      const prompt = rewritePrompt(result);
      for (const warning of result.warnings) expect(prompt).toContain(`- ${warning.name}: ${warning.message}`);
    }
  });

  it('블로그 표본의 인사말 경고도 프롬프트에 담는다', () => {
    for (const text of AI_BLOG_PROSE) {
      const result = analyze(text);
      const prompt = rewritePrompt(result);
      for (const warning of result.warnings) expect(prompt).toContain(`${warning.name}: ${warning.message}`);
    }
  });

  it('경고가 없는 글에는 문서 전체 절이 없다', () => {
    for (const text of HUMAN_PROSE) {
      const result = analyze(text);
      if (result.warnings.length > 0) continue;
      expect(rewritePrompt(result)).not.toContain('[문서 전체]');
    }
  });

  it('무시한 표현만 지시에서 빼고 같은 문장의 다른 표현은 남긴다', () => {
    const text = '결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다.';
    const result = analyze(text, '보고서');
    const dropped = result.spans.find((span) => span.text === '결론적으로')!;
    const prompt = rewritePrompt(result, { ignored: new Set([spanKey(dropped)]) });
    expect(prompt).not.toContain('- "결론적으로" (');
    expect(prompt).toContain('- "잠금 해제" (');
    expect(prompt).toContain('— "결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다."');
  });
});
