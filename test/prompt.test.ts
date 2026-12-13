import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { MarkdownReportExport, PromptExport } from '../src/prompt/exportTemplate';
import { MissingStepError, PromptBuilder, fixGroups, fixItemsFrom } from '../src/prompt/promptBuilder';

const text = '좋은 날이다. 결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다.';
const promptFor = (input: string): string => {
  const result = analyze(input, '일반');
  return new PromptExport(
    new PromptBuilder()
      .forTarget('ChatGPT')
      .withIntensity('보통')
      .inGenre('일반')
      .preserving()
      .withWarnings(result.warnings)
      .withItems(fixItemsFrom(result))
      .withOriginal(input)
      .build(),
  ).render();
};
const full = (target: 'ChatGPT' | 'Claude' | 'Gemini' | '기타' = 'ChatGPT') => {
  const result = analyze(text, '보고서');
  return new PromptBuilder()
    .forTarget(target)
    .withIntensity('보통')
    .inGenre('보고서')
    .preserving()
    .withWarnings(result.warnings)
    .withItems(fixItemsFrom(result))
    .withOriginal(text);
};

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
    expect(out).toContain('1. 문장 2 — "결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다."');
    expect(out).toContain('- "결론적으로" (D-1');
    expect(out).toContain('잠금 해제');
    expect(out).toContain('30% 이하');
  });

  it('한 문장에 걸린 표현이 여럿이면 문장 원문은 한 번만 적고 표현을 묶는다', () => {
    const result = analyze(text, '보고서');
    const out = new PromptExport(full().build()).render();
    const groups = fixGroups(fixItemsFrom(result));
    expect(out).toContain(`[고칠 곳] 문장 ${groups.length}곳 · 표현 ${fixItemsFrom(result).length}개`);
    expect(out.match(/^1\. 문장 2 — /gm)).toHaveLength(1);
    expect(groups[0].items).toHaveLength(2);
    expect(out).toContain('   - "잠금 해제" (AST-01');
  });

  it('문서 전체 경고마다 무엇을 고칠지 지시를 붙인다', () => {
    const repeated = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.';
    const result = analyze(repeated);
    const out = new PromptExport(
      new PromptBuilder()
        .forTarget('ChatGPT')
        .withIntensity('보통')
        .inGenre('일반')
        .preserving()
        .withWarnings(result.warnings)
        .withItems(fixItemsFrom(result))
        .withOriginal(repeated)
        .build(),
    ).render();
    expect(result.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
    expect(out).toContain('[문서 전체]');
    expect(out).toContain('- 같은 종결어미 연속: 같은 종결어미("니다")가 4문장 연속됩니다. 걸린 문장: 1~4번째. 연속된 문장의 끝을 서로 다른 어미로 바꿉니다. 뜻과 말투는 그대로 둡니다.');
    expect(out.indexOf('[문서 전체]')).toBeLessThan(out.indexOf('[고칠 곳]'));
    expect(out).toContain('- [문서 전체]의 지시를 함께 반영했는가');
  });

  it('문장별 지적 없이 문서 경고만 있으면 그대로 돌려주라고 하지 않는다', () => {
    const repeated = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.';
    const result = analyze(repeated);
    expect(fixItemsFrom(result)).toHaveLength(0);
    expect(result.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
    const out = promptFor(repeated);
    expect(out).toContain('[고칠 곳] 문장별로 표시된 곳이 없습니다.');
    expect(out).toContain('- 문장별로 고칠 곳은 없습니다. 위 [문서 전체] 지시만 반영해 고쳐 주세요.');
    expect(out).toContain('- 같은 종결어미 연속:');
    expect(out).not.toContain('글을 그대로 돌려주세요');
  });

  it('문장별 지적도 문서 경고도 없으면 그대로 돌려주라고 한다', () => {
    const clean = '오늘은 비가 온다. 바람도 분다.';
    const result = analyze(clean);
    expect(result.warnings).toHaveLength(0);
    expect(fixItemsFrom(result)).toHaveLength(0);
    const out = promptFor(clean);
    expect(out).toContain('[고칠 곳] 문장별로 표시된 곳이 없습니다.');
    expect(out).toContain('- 표시된 곳이 없습니다. 글을 그대로 돌려주세요.');
    expect(out).not.toContain('[문서 전체]');
  });

  it('경고가 없으면 문서 전체 절을 넣지 않고, 모르는 경고는 원래 문구만 쓴다', () => {
    const clean = new PromptExport(full().build()).render();
    expect(clean).not.toContain('[문서 전체]');
    expect(clean).not.toContain('[문서 전체]의 지시를 함께 반영했는가');
    const unknown = new PromptExport({ ...full().build(), warnings: [{ id: 'M-ETC', name: '기타', value: 1, message: '기타 경고입니다.' }] }).render();
    expect(unknown).toContain('- 기타: 기타 경고입니다.\n');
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
