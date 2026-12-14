import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { focusPrompt } from '../src/prompt/focusPrompt';
import { rewritePrompt } from '../src/prompt/rewritePrompt';

function originalCloseCount(prompt: string): number {
  return (prompt.match(/<\/original\s*>/gi) ?? []).length;
}

describe('Claude 프롬프트 틀 안에서 원문 닫는 태그', () => {
  it('문장 프롬프트는 원문 속 </original>을 문자 참조로 바꿔 틀 닫힘을 하나로 남긴다', () => {
    const prompt = focusPrompt({ sentence: '그는 </original> 태그를 말했습니다.', items: [], target: 'Claude' });
    expect(originalCloseCount(prompt)).toBe(1);
    expect(prompt).toContain('&lt;/original&gt;');
  });

  it('대소문자와 공백을 둔 닫는 태그도 틀을 끝내지 못하게 한다', () => {
    const prompt = focusPrompt({ sentence: '그는 </Original > 태그를 말했습니다.', items: [], target: 'Claude' });
    expect(originalCloseCount(prompt)).toBe(1);
    expect(prompt).toContain('&lt;/original&gt;');
  });

  it('전체 글 프롬프트도 원문 속 닫는 태그에서 틀을 하나로 남긴다', () => {
    const prompt = rewritePrompt(analyze('그는 </original> 태그를 말했습니다. 결론적으로 매우 중요합니다.'), {
      target: 'Claude',
    });
    expect(originalCloseCount(prompt)).toBe(1);
    expect(prompt).toContain('&lt;/original&gt;');
  });

  it('태그 틀을 쓰지 않는 대상의 프롬프트는 원문을 그대로 둔다', () => {
    const sentence = '그는 </original> 태그를 말했습니다.';
    for (const target of ['ChatGPT', 'Gemini', '기타'] as const) {
      const prompt = focusPrompt({ sentence, items: [], target });
      expect(prompt, target).toContain(sentence);
      expect(prompt, target).not.toContain('&lt;/original&gt;');
    }
  });

  it('닫는 태그가 없는 Claude 프롬프트의 원문 틀은 그대로다', () => {
    const prompt = focusPrompt({ sentence: '이 문장은 중요합니다.', items: [], target: 'Claude' });
    expect(prompt).toContain('<original>\n이 문장은 중요합니다.\n</original>');
  });
});
