import { describe, expect, it } from 'vitest';
import { type PriorityItem } from '../src/engine/priority';
import { focusPrompt, focusPrompts } from '../src/prompt/focusPrompt';

const ITEMS: PriorityItem[] = [
  {
    expression: '이 문제에 있어',
    ruleId: 'D-2',
    ruleName: '군더더기',
    prescription: '문장에서 뜻을 더하지 않는 "에 있어"를 지웁니다.',
  },
  {
    expression: '결론적으로',
    ruleId: 'A-3',
    ruleName: '결론 도입',
    prescription: '"결론적으로"를 지우고 바로 결론을 씁니다.',
  },
];

describe('문장 하나 고치기 프롬프트', () => {
  it('한 문장만 다루라는 지시와 그 문장, 걸린 곳의 처방을 담는다', () => {
    const prompt = focusPrompt({ sentence: '  이 문제에 있어 결론적으로 중요하다.  ', items: ITEMS });
    expect(prompt).toContain('아래 한 문장만 고칩니다.');
    expect(prompt).toContain('[문장]\n이 문제에 있어 결론적으로 중요하다.');
    for (const item of ITEMS) {
      expect(prompt).toContain(`"${item.expression}" (${item.ruleId} ${item.ruleName}): ${item.prescription}`);
    }
    expect(prompt).toContain('- 원문의 뜻·사실·숫자·고유명사를 그대로 둡니다.');
    expect(prompt).toContain('1. 고친 문장 하나');
    expect(prompt).toContain('2. 바꾼 이유 한 줄');
  });

  it('다른 문장이나 문서 전체 지시를 넣지 않는다', () => {
    const prompt = focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1) });
    expect(prompt).not.toContain('결론적으로');
    expect(prompt).not.toContain('[문서 전체]');
  });

  it('고른 강도를 문장 프롬프트에 그대로 적는다', () => {
    const input = { sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1) };
    expect(focusPrompt({ ...input, intensity: '가볍게' })).toContain(
      '강도: 가볍게. 표시한 표현만 최소한으로 바꿉니다.',
    );
    expect(focusPrompt({ ...input, intensity: '보통' })).toContain(
      '강도: 보통. 표시한 표현을 고치고, 그 문장 안에서 어색해진 곳은 함께 다듬습니다.',
    );
    expect(focusPrompt(input)).toContain('강도: 보통.');
    expect(focusPrompt({ ...input, intensity: '가볍게' })).not.toContain('함께 다듬습니다');
  });

  it('대상 AI에 맞는 첫 문장을 쓴다', () => {
    const input = { sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1) };
    expect(focusPrompt({ ...input, target: 'ChatGPT' }).split('\n')[0]).toBe('당신은 한국어 원고를 다듬는 편집자입니다.');
    expect(focusPrompt({ ...input, target: 'Claude' }).split('\n')[0]).toContain('<original>');
    expect(focusPrompt({ ...input, target: '기타' }).split('\n')[0]).toBe('한국어 원고를 다듬는 편집자로서 작업하세요.');
  });

  it('걸린 곳이 하나도 없으면 빈 목록을 남긴다', () => {
    const prompt = focusPrompt({ sentence: '오늘은 비가 온다.', items: [] });
    expect(prompt).toContain('[고칠 곳]\n[문장]\n오늘은 비가 온다.');
  });

  it('무시한 지적이 있으면 그 수를 문장 프롬프트에 밝힌다', () => {
    const prompt = focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1), ignoredCount: 2 });
    expect(prompt).toContain('무시로 뺀 지적 2개');
  });

  it('무시한 지적이 없으면 무시 수를 밝히지 않는다', () => {
    expect(focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS })).not.toContain('무시로 뺀 지적');
  });
});

describe('여러 문장의 프롬프트', () => {
  it('문장 번호마다 그 문장만 담은 프롬프트를 고른 대상 AI로 만든다', () => {
    const prompts = focusPrompts(
      [
        { number: 1, text: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1) },
        { number: 4, text: '결론적으로 그렇다.', items: ITEMS.slice(1) },
      ],
      'Claude',
      '가볍게',
    );
    expect([...prompts.keys()]).toEqual([1, 4]);
    expect(prompts.get(1)).toBe(
      focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1), target: 'Claude', intensity: '가볍게' }),
    );
    expect(prompts.get(1)).toContain('강도: 가볍게.');
    expect(prompts.get(4)).toContain('"결론적으로" (A-3');
    expect(prompts.get(4)).not.toContain('이 문제에 있어');
  });

  it('문장별 무시 수를 프롬프트로 넘긴다', () => {
    const prompts = focusPrompts(
      [{ number: 1, text: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1), ignoredCount: 1 }],
      'ChatGPT',
      '보통',
    );
    expect(prompts.get(1)).toContain('무시로 뺀 지적 1개');
  });

  it('문장이 없으면 빈 목록을 돌려준다', () => {
    expect(focusPrompts([], 'ChatGPT', '보통').size).toBe(0);
  });
});
