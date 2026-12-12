import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { MarkdownReportExport, PromptExport } from '../src/prompt/exportTemplate';
import { MissingStepError, PromptBuilder, fixItemsFrom } from '../src/prompt/promptBuilder';

const text = '좋은 날이다. 결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다.';
const full = (target: 'ChatGPT' | 'Claude' | 'Gemini' | '기타' = 'ChatGPT') =>
  new PromptBuilder().forTarget(target).withIntensity('보통').inGenre('보고서').preserving().withItems(fixItemsFrom(analyze(text, '보고서'))).withOriginal(text);

describe('PromptBuilder', () => {
  it('필수 단계가 빠지면 build()가 빠진 단계를 담은 오류를 던진다', () => {
    const b = new PromptBuilder().forTarget('Claude').withOriginal(text);
    expect(() => b.build()).toThrow(MissingStepError);
    try {
      b.build();
    } catch (e) {
      expect((e as MissingStepError).missing).toEqual(['강도', '장르', '보존 규칙', '고칠 곳']);
    }
    expect(() => full().withOriginal('   ').build()).toThrow(/원문/);
  });

  it('역할 → 지킬 것 → 고칠 곳 → 출력 형식 → 원문 순서로 조립한다', () => {
    const out = new PromptExport(full().build()).render();
    const order = ['편집자', '[지킬 것]', '[고칠 곳]', '[출력 형식]', '[원문]'].map((k) => out.indexOf(k));
    expect(order.every((v) => v >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(out).toContain('문장 2 — "결론적으로" (D-1');
    expect(out).toContain('잠금 해제');
    expect(out).toContain('30% 이하');
  });

  it('대상별로 머리·꼬리만 다르다: Claude는 원문을 XML 태그로 감싼다', () => {
    const claude = new PromptExport(full('Claude').build()).render();
    const gpt = new PromptExport(full('ChatGPT').build()).render();
    expect(claude).toContain(`<original>\n${text}\n</original>`);
    expect(claude).toContain('<revised>');
    expect(gpt).not.toContain('<original>');
    const middle = (s: string) => s.slice(s.indexOf('[지킬 것]'), s.indexOf('[출력 형식]'));
    expect(middle(claude)).toBe(middle(gpt));
    expect(new PromptExport(full('Gemini').build()).render().startsWith('역할:')).toBe(true);
  });

  it('무시한 항목은 고칠 곳에서 빠진다', () => {
    const r = analyze(text, '보고서');
    const d1 = r.spans.find((s) => s.ruleId === 'D-1')!;
    const items = fixItemsFrom(r, new Set([`${d1.ruleId}:${d1.start}:${d1.end}`]));
    expect(items.some((i) => i.ruleName.startsWith('D-1'))).toBe(false);
  });
});

describe('MarkdownReportExport', () => {
  it('같은 골격(머리 → 항목 → 꼬리)으로 표를 만든다', () => {
    const md = new MarkdownReportExport(analyze(text)).render();
    expect(md.startsWith('# AI 티 검사 결과')).toBe(true);
    expect(md).toMatch(/\| 2 \| 결론적으로 \| D-1/);
    expect(new MarkdownReportExport(analyze('좋은 날이다.')).render()).toContain('걸린 곳이 없습니다');
  });
});
