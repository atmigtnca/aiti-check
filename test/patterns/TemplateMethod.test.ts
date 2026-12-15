import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine/pipeline';
import { ExportTemplate, MarkdownReportExport, PromptExport } from '../../src/prompt/exportTemplate';
import type { RewritePrompt } from '../../src/prompt/promptBuilder';

function promptData(): RewritePrompt {
  return {
    target: 'ChatGPT',
    intensity: '보통',
    genre: '일반',
    preserveRules: ['사실은 그대로 둔다.'],
    warnings: [],
    items: [],
    ignoredCount: 0,
    original: '원문이다.',
  };
}

class SampleExport extends ExportTemplate<string, string> {
  protected header(): string {
    return '머리';
  }
  protected items(): string[] {
    return [];
  }
  protected item(item: string): string {
    return item;
  }
  protected footer(): string {
    return '꼬리';
  }
  protected empty(): string {
    return '빈목록';
  }
}

describe('Template Method 내보내기 골격', () => {
  it('PromptExport는 골격 render()를 그대로 쓰고 훅만 바꾼다', () => {
    expect(Object.prototype.hasOwnProperty.call(PromptExport.prototype, 'render')).toBe(false);
    const rendered = new PromptExport(promptData()).render();
    expect(rendered).toContain('당신은 한국어 원고를 다듬는 편집자입니다.');
    expect(rendered).toContain('원문이다.');
  });

  it('MarkdownReportExport는 render()를 재정의한다', () => {
    expect(Object.prototype.hasOwnProperty.call(MarkdownReportExport.prototype, 'render')).toBe(true);
    const result = analyze('결론적으로 이 방법이 낫다.');
    const rendered = new MarkdownReportExport(result).render();
    expect(rendered.startsWith('# AI 티 검사 결과')).toBe(true);
  });

  it('템플릿 render()는 머리·항목·꼬리를 정해진 구분으로 잇는다', () => {
    const rendered = new SampleExport('데이터').render();
    expect(rendered).toBe('머리\n\n빈목록\n\n꼬리');
  });
});
