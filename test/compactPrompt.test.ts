import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { fitPromptToLimit, PROMPT_CHAR_MAX } from '../src/prompt/compactPrompt';
import { fixItemsFrom, spanKey, type FixItem, type RewritePrompt } from '../src/prompt/promptBuilder';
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

  it('규칙이 아주 많으면 감점 높은 규칙부터 처방을 남기고 한도를 지킨다', () => {
    const original = '원'.repeat(20_000);
    const items = Array.from({ length: 150 }, (_, index) => ({
      ruleId: `R-${index}`,
      sentence: index + 1,
      sentenceText: '',
      expression: `표현${index}`,
      ruleName: `R-${index} 규칙 이름 ${index}`,
      prescriptions: [`처방 ${'가'.repeat(80)}`],
      points: 1,
    }));
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items,
      ignoredCount: 0,
      original,
    };
    const prompt = `머리말\n[고칠 곳] ${'x'.repeat(12_000)}\n\n[출력 전 확인]\n확인\n${original}`;
    const fitted = fitPromptToLimit(prompt, spec);
    expect(fitted.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(fitted).toContain('걸린 곳 150곳');
    expect(fitted).toContain('R-0 규칙 이름 0');
    expect(fitted).toMatch(/외 \d+가지 규칙도 원문에서 찾아 모두 고칩니다/);
    expect(fitted.endsWith(original)).toBe(true);
  });

  it('규칙이 270가지여도 한도를 넘지 않고 높은 감점 처방부터 남긴다', () => {
    const original = '원'.repeat(20_000);
    const items = Array.from({ length: 270 }, (_, index) => ({
      ruleId: `R-${index}`,
      sentence: index + 1,
      sentenceText: '',
      expression: `표현${index}`,
      ruleName: `R-${index} ${'아주 긴 규칙 이름 '.repeat(4)}${index}`,
      prescriptions: [`처방${index} ${'가'.repeat(200)}`],
      points: 270 - index,
    }));
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items,
      ignoredCount: 0,
      original,
    };
    const prompt = `머리말\n[고칠 곳] ${'x'.repeat(12_000)}\n\n[출력 전 확인]\n확인\n${original}`;
    const fitted = fitPromptToLimit(prompt, spec);
    expect(fitted.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(fitted).toContain('걸린 곳 270곳');
    expect(fitted).toContain('처방0');
    expect(fitted).toMatch(/외 \d+가지 규칙도 원문에서 찾아 모두 고칩니다/);
    expect(fitted.endsWith(original)).toBe(true);
  });

  it('맨 뒤에 있어도 감점이 가장 높은 규칙 처방을 먼저 남긴다', () => {
    const original = '원'.repeat(20_000);
    const lowItems = Array.from({ length: 80 }, (_, index) => ({
      ruleId: `L-${index}`,
      sentence: index + 1,
      sentenceText: '',
      expression: `표현${index}`,
      ruleName: `L-${index} 낮은 규칙 ${index}`,
      prescriptions: [`낮은 처방 ${'가'.repeat(300)}`],
      points: 1,
    }));
    const items = [
      ...lowItems,
      {
        ruleId: '핵심',
        sentence: 81,
        sentenceText: '',
        expression: '핵심 표현',
        ruleName: '핵심 높은 규칙',
        prescriptions: ['핵심 처방'],
        points: 500,
      },
    ];
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items,
      ignoredCount: 0,
      original,
    };
    const prompt = `머리말\n[고칠 곳] ${'x'.repeat(12_000)}\n\n[출력 전 확인]\n확인\n${original}`;
    const fitted = fitPromptToLimit(prompt, spec);
    expect(fitted.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(fitted).toContain('핵심 높은 규칙 — 핵심 처방');
    const keptCount = fitted.split('\n').filter((line) => /^\d+\. /.test(line)).length;
    expect(fitted).toContain(`외 ${items.length - keptCount}가지 규칙도 원문에서 찾아 모두 고칩니다`);
  });

  it('처방 한 줄이 한도를 넘으면 규칙 이름만 모아 남기고 처방은 넣지 않는다', () => {
    const original = '원'.repeat(20_000);
    const items = Array.from({ length: 10 }, (_, index) => ({
      ruleId: `R-${index}`,
      sentence: index + 1,
      sentenceText: '',
      expression: `표현${index}`,
      ruleName: `R-${index} 규칙 ${index}`,
      prescriptions: ['처'.repeat(12_000)],
      points: 10 - index,
    }));
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items,
      ignoredCount: 0,
      original,
    };
    const prompt = `머리말\n[고칠 곳] ${'x'.repeat(12_000)}\n\n[출력 전 확인]\n확인\n${original}`;
    const fitted = fitPromptToLimit(prompt, spec);
    expect(fitted.length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(fitted).toContain('외 10가지 규칙도 원문에서 찾아 모두 고칩니다: R-0 규칙 0, R-1 규칙 1');
    expect(fitted).toContain('R-9 규칙 9');
    expect(fitted).not.toContain('처'.repeat(100));
    expect(fitted.endsWith(original)).toBe(true);
  });

  it('이모지가 많은 글도 글자 수 기준으로 세어 상세 안내를 남긴다', () => {
    const sentence = `결론적으로 혁신을 이끌어내고 있으며 앞으로도 지속될 것으로 보인다. ${'🚀'.repeat(64)} `;
    const text = sentence.repeat(190);
    expect([...text].length).toBeLessThanOrEqual(20_000);
    const fitted = rewritePrompt(analyze(text, '일반'));
    expect([...fitted].length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(fitted).toMatch(/문장 [\d, ]+ 외 \d+곳 · 표현/);
  });

  it('원문이 이모지투성이여도 처방을 남기고 글자 수 한도를 지킨다', () => {
    const original = '🚀'.repeat(19_000);
    const items = Array.from({ length: 5 }, (_, index) => ({
      ruleId: `R-${index}`,
      sentence: index + 1,
      sentenceText: '',
      expression: `표현${index}`,
      ruleName: `R-${index} 규칙 ${index}`,
      prescriptions: [`처방 ${index}`],
      points: 5 - index,
    }));
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items,
      ignoredCount: 0,
      original,
    };
    const prompt = `머리말\n[고칠 곳] ${'x'.repeat(12_000)}\n\n[출력 전 확인]\n확인\n${original}`;
    const fitted = fitPromptToLimit(prompt, spec);
    expect([...fitted].length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    expect(fitted).toContain('R-0 규칙 0 — 처방 0');
    expect(fitted.endsWith(original)).toBe(true);
  });

  it('묶어도 원문·보존 규칙·출력 전 확인은 그대로 남는다', () => {
    expect(prompt).toContain('[지킬 것]');
    expect(prompt).toContain('[출력 전 확인]');
    expect(prompt).toContain(result.text);
    expect(prompt).toContain('고친 글만 출력하세요.');
  });

  it('고칠 곳 절이 없는 긴 프롬프트도 글자 수 상한을 글자 경계에서 지킨다', () => {
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items: [],
      ignoredCount: 0,
      original: '원문',
    };
    const fitted = fitPromptToLimit(`${'가'.repeat(29_999)}🚀${'나'.repeat(500)}`, spec);
    expect([...fitted].length).toBe(PROMPT_CHAR_MAX);
    expect(fitted.endsWith('🚀')).toBe(true);
  });

  it('머리말이나 원문이 상한을 넘게 길어도 끝내 글자 수 상한을 지킨다', () => {
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items: [
        {
          ruleId: 'R-0',
          sentence: 1,
          sentenceText: '',
          expression: '표현',
          ruleName: '규칙',
          prescriptions: ['처방'],
          points: 3,
        },
      ],
      ignoredCount: 0,
      original: '원문',
    };
    const headHuge = `${'가'.repeat(29_980)}\n[고칠 곳] ${'x'.repeat(500)}\n\n[출력 전 확인]\n확인`;
    expect([...fitPromptToLimit(headHuge, spec)].length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
    const footHuge = `머리말\n[고칠 곳] ${'x'.repeat(500)}\n\n[출력 전 확인]\n${'원'.repeat(31_000)}`;
    expect([...fitPromptToLimit(footHuge, spec)].length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
  });

  it('깨진 지적 항목이 섞여도 예외 없이 묶고 나쁜 표기를 남기지 않는다', () => {
    const broken: FixItem[] = [
      {
        ruleId: 'B-0',
        sentence: Number.NaN,
        sentenceText: '',
        expression: 42 as unknown as string,
        ruleName: '깨진 규칙',
        prescriptions: '처방 셋' as unknown as string[],
        points: Number.NaN,
      },
      null as unknown as FixItem,
      {
        ruleId: 'C-0',
        sentence: 2,
        sentenceText: '',
        expression: '정상 표현',
        ruleName: '정상 규칙',
        prescriptions: ['정상 처방'],
        points: 5,
      },
    ];
    const spec: RewritePrompt = {
      target: 'ChatGPT',
      intensity: '보통',
      genre: '일반',
      preserveRules: [],
      warnings: [],
      items: broken,
      ignoredCount: 0,
      original: '원문',
    };
    const prompt = `머리말\n[고칠 곳] ${'x'.repeat(31_000)}\n\n[출력 전 확인]\n확인`;
    const fitted = fitPromptToLimit(prompt, spec);
    expect(fitted).not.toContain('NaN');
    expect(fitted).toContain('깨진 규칙');
    expect(fitted).toContain('문장 2');
    expect([...fitted].length).toBeLessThanOrEqual(PROMPT_CHAR_MAX);
  });
});
