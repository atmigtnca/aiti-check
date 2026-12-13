import { describe, expect, it } from 'vitest';
import { scanMarkup } from '../src/engine/markdown';
import { type PriorityItem } from '../src/engine/priority';
import { focusPrompt, focusPrompts } from '../src/prompt/focusPrompt';

const ITEMS: PriorityItem[] = [
  {
    expression: '이 문제에 있어',
    ruleId: 'D-2',
    ruleName: '군더더기',
    prescription: '문장에서 뜻을 더하지 않는 "에 있어"를 지웁니다.',
    labels: ['D-2 군더더기'],
    prescriptions: ['문장에서 뜻을 더하지 않는 "에 있어"를 지웁니다.'],
  },
  {
    expression: '결론적으로',
    ruleId: 'A-3',
    ruleName: '결론 도입',
    prescription: '"결론적으로"를 지우고 바로 결론을 씁니다.',
    labels: ['A-3 결론 도입'],
    prescriptions: ['"결론적으로"를 지우고 바로 결론을 씁니다.'],
  },
];

describe('문장 하나 고치기 프롬프트', () => {
  it('한 문장만 다루라는 지시와 그 문장, 걸린 곳의 처방을 담는다', () => {
    const prompt = focusPrompt({ sentence: '  이 문제에 있어 결론적으로 중요하다.  ', items: ITEMS });
    expect(prompt).toContain('아래 한 문장만 고칩니다.');
    expect(prompt).toContain('[원문]\n이 문제에 있어 결론적으로 중요하다.');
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

  it('한 자리를 두 규칙이 짚으면 두 규칙 이름과 처방을 모두 적는다', () => {
    const overlapped: PriorityItem = {
      expression: '라고 할 수 있습니다',
      ruleId: 'D-1',
      ruleName: '결산·요약 상투구',
      prescription: '결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다.',
      labels: ['D-1 결산·요약 상투구', 'WEB-078 ~라고 할 수 있습니다·~로 볼 수 있습니다'],
      prescriptions: [
        '결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다.',
        "삭제: 형식적 꼬리만 떼어 '~이다'로 끝낸다. 판단 유보가 담긴 완곡은 그대로 둔다.",
      ],
    };
    const prompt = focusPrompt({ sentence: '이는 대표적인 사례라고 할 수 있습니다.', items: [overlapped] });
    expect(prompt).toContain(
      `- "라고 할 수 있습니다" (D-1 결산·요약 상투구 · WEB-078 ~라고 할 수 있습니다·~로 볼 수 있습니다): 결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다. / 삭제: 형식적 꼬리만 떼어 '~이다'로 끝낸다. 판단 유보가 담긴 완곡은 그대로 둔다.`,
    );
  });

  it('걸린 곳이 하나도 없으면 빈 목록 대신 그대로 돌려주라고 적는다', () => {
    const prompt = focusPrompt({ sentence: '오늘은 비가 온다.', items: [] });
    expect(prompt).toContain('[고칠 곳]\n- 고칠 곳이 없습니다. 이 문장을 그대로 돌려주세요.\n[원문]\n오늘은 비가 온다.');
  });

  it('대상 AI가 Claude이면 고친 문장을 revised 태그 안에 출력하라고 적는다', () => {
    const input = { sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1) };
    expect(focusPrompt({ ...input, target: 'Claude' })).toContain('1. 고친 문장 하나를 <revised> 태그 안에 출력합니다');
    expect(focusPrompt({ ...input, target: 'ChatGPT' })).toContain('1. 고친 문장 하나\n2. 바꾼 이유 한 줄');
    expect(focusPrompt({ ...input, target: 'ChatGPT' })).not.toContain('<revised>');
    expect(focusPrompt({ ...input, target: 'Gemini' })).not.toContain('<revised>');
  });

  it('문장에 링크나 코드가 있으면 손대지 말라는 보존 규칙을 더한다', () => {
    const link = focusPrompt({ sentence: '결론적으로 [공식 안내](https://example.com/guide)를 확인하세요.', items: ITEMS.slice(1) });
    expect(link).toContain('- 코드 블록·표·링크 주소·HTML 태그는 손대지 않고 그대로 둡니다.');
    const code = focusPrompt({ sentence: '결론적으로 `npm run build` 명령을 실행하세요.', items: ITEMS.slice(1) });
    expect(code).toContain('- 코드 블록·표·링크 주소·HTML 태그는 손대지 않고 그대로 둡니다.');
    const plain = focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1) });
    expect(plain).not.toContain('코드 블록');
  });

  it('맨주소·닫는 태그·굵은 표시·각주가 든 문장에도 손대지 말라는 보존 규칙을 더한다', () => {
    const sentences = [
      '자세한 내용은 https://example.com/guide 에서 확인하실 수 있습니다.',
      '자세한 내용은 www.example.com/guide 에서 확인하실 수 있습니다.',
      '본문은 여기까지입니다.</p>',
      '**중요하다**는 말을 이 문장은 합니다.',
      '이 주장에는 근거가 있다[^1].',
      '자세한 내용은 [안내 문서][guide]를 참고하세요.',
      '> 이 말은 중요합니다.',
    ];
    for (const sentence of sentences) {
      expect(focusPrompt({ sentence, items: ITEMS.slice(0, 1) }), sentence).toContain(
        '- 코드 블록·표·링크 주소·HTML 태그는 손대지 않고 그대로 둡니다.',
      );
    }
  });

  it('문장 프롬프트의 마크업 판정은 검사 엔진의 판정과 같다', () => {
    const sentences = [
      '결론적으로 [공식 안내](https://example.com/guide)를 확인하세요.',
      '문의는 help@example.com 으로 보내 주세요.',
      '이 문장은 중요합니다.',
      '이 방식[표 1]은 중요합니다.',
      '| 항목 | 값 | 중요하다 |',
    ];
    for (const sentence of sentences) {
      const hasRule = focusPrompt({ sentence, items: ITEMS.slice(0, 1) }).includes('코드 블록');
      expect(hasRule, sentence).toBe(scanMarkup(sentence).hasMarkup);
    }
  });

  it('Claude 문장 프롬프트는 문장을 original 태그로 감싸고 고친 문장을 revised 태그로 받는다', () => {
    const prompt = focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1), target: 'Claude' });
    expect(prompt).toContain('<original>\n이 문제에 있어 중요하다.\n</original>');
    expect(prompt).toContain('1. 고친 문장 하나를 <revised> 태그 안에 출력합니다.');
    expect(prompt).toContain('2. 바꾼 이유 한 줄은 태그 밖에 적습니다.');
    expect(prompt).not.toContain('[원문]');
  });

  it('Claude가 아닌 대상의 문장 프롬프트는 태그 틀을 쓰지 않는다', () => {
    for (const target of ['ChatGPT', 'Gemini', '기타'] as const) {
      const prompt = focusPrompt({ sentence: '이 문제에 있어 중요하다.', items: ITEMS.slice(0, 1), target });
      expect(prompt, target).toContain('[원문]\n이 문제에 있어 중요하다.');
      expect(prompt, target).not.toContain('<original>');
      expect(prompt, target).not.toContain('<revised>');
      expect(prompt, target).toContain('1. 고친 문장 하나\n2. 바꾼 이유 한 줄');
    }
  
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
