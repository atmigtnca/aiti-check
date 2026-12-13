import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { PromptExport } from '../src/prompt/exportTemplate';
import { type FixItem, PromptBuilder, fixItemsFrom } from '../src/prompt/promptBuilder';
import { ruleBriefs } from '../src/prompt/ruleBrief';

const build = (input: string, items: readonly FixItem[]): string =>
  new PromptExport(
    new PromptBuilder()
      .forTarget('ChatGPT')
      .withIntensity('보통')
      .inGenre('일반')
      .preserving()
      .withWarnings([])
      .withItems([...items])
      .withOriginal(input)
      .build(),
  ).render();

const item = (ruleId: string, name: string, points: number, prescription: string, expression: string, sentence = 1): FixItem => ({
  ruleId,
  sentence,
  sentenceText: '문장',
  expression,
  ruleName: `${ruleId} ${name}`,
  prescriptions: [prescription],
  points,
});

const itemLines = (prompt: string): string[] => prompt.split('\n').filter((line) => line.startsWith('   - '));

describe('프롬프트 규칙 요약', () => {
  it('같은 규칙의 처방은 요약에 한 번만 적고 문장별 목록에서는 처방을 뺀다', () => {
    const prescription = '한 문단에 같은 말을 세 번 이상 쓰지 않습니다.';
    const items = [
      item('A-3', '반복 어휘', 3, prescription, '정말', 1),
      item('A-3', '반복 어휘', 2, prescription, '매우', 2),
    ];
    const out = build('본문', items);
    expect(out.split(prescription)).toHaveLength(2);
    expect(itemLines(out)).toHaveLength(2);
    expect(itemLines(out).every((line) => !line.includes(prescription))).toBe(true);
    expect(out).toContain('- A-3 반복 어휘 2곳 5점: ' + prescription);
  });

  it('같은 규칙이라도 겹친 다른 규칙의 이름이 규칙 요약에 남는다', () => {
    const grouped: FixItem = {
      ...item('F-5', '"~적 N" 복합 추상어 연쇄', 3, '추상 수식어를 구체적인 말로 바꾼다.', '혁신적인', 2),
      ruleName: 'F-5 "~적 N" 복합 추상어 연쇄 · E-6 추상 수식어 "혁신적인/지속가능한"',
    };
    const briefs = ruleBriefs([item('F-5', '"~적 N" 복합 추상어 연쇄', 3, '막연한 수식을 줄인다.', '지속가능한', 1), grouped]);
    expect(briefs).toHaveLength(1);
    expect(briefs[0].ruleName).toContain('E-6 추상 수식어');
    expect(briefs[0].prescriptions).toContain('추상 수식어를 구체적인 말로 바꾼다.');
    const out = build('본문', [item('F-5', '"~적 N" 복합 추상어 연쇄', 3, '막연한 수식을 줄인다.', '지속가능한', 1), grouped]);
    expect(out).toContain('E-6 추상 수식어');
  });

  it('감점이 큰 규칙을 먼저 두고 같은 감점이면 걸린 수가 많은 쪽을 앞세운다', () => {
    const briefs = ruleBriefs([
      item('B-1', '작은 감점', 1, '처방 하나', '가', 3),
      item('B-2', '같은 감점 두 곳', 2, '처방 둘', '나', 2),
      item('B-2', '같은 감점 두 곳', 2, '처방 둘', '다', 4),
      item('B-3', '큰 감점', 3, '처방 셋', '라', 5),
      item('B-4', '같은 감점 한 곳', 2, '처방 넷', '마', 6),
    ]);
    expect(briefs.map((brief) => brief.ruleId)).toEqual(['B-2', 'B-3', 'B-4', 'B-1']);
    expect(briefs[0]).toMatchObject({ count: 2, points: 4, expressions: ['나', '다'] });
  });

  it('프롬프트 머리의 감점 합은 지적 가중치 합과 같다', () => {
    const text = '좋은 날이다. 결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다.';
    const result = analyze(text, '일반');
    const items = fixItemsFrom(result);
    const total = result.spans.reduce((sum, span) => sum + span.weight, 0);
    const out = build(text, items);
    expect(items.length).toBeGreaterThan(0);
    expect(out).toContain(`감점 ${total}점`);
    expect(out).toContain(`[규칙 요약] 감점이 큰 규칙부터 손봅니다.`);
  });

  it('고칠 곳이 없으면 규칙 요약 절을 넣지 않는다', () => {
    const out = build('오늘은 비가 온다.', []);
    expect(out).not.toContain('[규칙 요약]');
    expect(out).not.toContain('감점 0점');
  });
});

describe('프롬프트 규칙 요약이 붙은 실제 검사 결과', () => {
  it('같은 규칙이 두 문장에 걸리면 처방은 규칙 줄에 한 번, 문장별 줄에는 규칙 이름만 남는다', () => {
    const repeated = '결론적으로 이 교육은 효과적입니다. 결론적으로 우리는 성장했습니다.';
    const result = analyze(repeated, '일반');
    const items = fixItemsFrom(result);
    const out = build(repeated, items);
    expect(items.filter((item) => item.ruleId === 'D-1')).toHaveLength(2);
    expect(items).toHaveLength(3);
    expect(out.split('결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다.')).toHaveLength(2);
    expect(out).toContain('- D-1 결산·요약 상투구 2곳 4점: 결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다.');
    expect(itemLines(out)).toEqual([
      '   - "결론적으로" (D-1 결산·요약 상투구)',
      '   - "효과적입니다" (E-1 막연한 효과·도움 주장)',
      '   - "결론적으로" (D-1 결산·요약 상투구)',
    ]);
  });
});
