import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { CUSTOM_RULE_PREFIX, toCustomRule } from '../src/engine/rules/customRule';
import {
  compilePattern,
  draftFromRule,
  editFromRule,
  normalizeMemberIds,
  normalizeRuleSetDraft,
  normalizeRuleSetEdit,
  RuleSetValidationError,
  type RuleSetDraft,
  type RuleSetRecord,
} from '../src/rules/ruleSetModel';

function draft(overrides: Partial<RuleSetDraft> = {}): RuleSetDraft {
  return {
    name: '접속 부사 쉼표',
    pattern: '또한,',
    prescription: '접속 부사를 지우고 문장을 나눕니다.',
    genre: '전체',
    goodExample: '또한, 이 결과는 중요하다.',
    badExample: '그러나 결과는 중요하다.',
    ...overrides,
  };
}

function messageOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return error instanceof RuleSetValidationError ? error.message : '';
  }
  return '';
}

describe('사용자 규칙 검증', () => {
  it('이름·정규식·처방·예문의 앞뒤 공백을 지우고 그대로 담는다', () => {
    const normalized = normalizeRuleSetDraft(draft({ name: '  접속 부사  ', pattern: ' 또한, ' }));
    expect(normalized.name).toBe('접속 부사');
    expect(normalized.pattern).toBe('또한,');
    expect(normalized.prescription).toBe('접속 부사를 지우고 문장을 나눕니다.');
  });

  it('컴파일되지 않는 정규식을 거절한다', () => {
    expect(messageOf(() => compilePattern('(열리지 않은 괄호'))).toContain('정규식이 올바르지 않습니다');
    expect(messageOf(() => normalizeRuleSetDraft(draft({ pattern: '[a-' })))).toContain('정규식이 올바르지 않습니다');
  });

  it('빈 문자열과 맞는 정규식을 거절한다', () => {
    expect(messageOf(() => compilePattern('^'))).toContain('빈 문자열과 맞는 정규식은 쓸 수 없습니다');
    expect(messageOf(() => compilePattern('가*'))).toContain('빈 문자열과 맞는 정규식은 쓸 수 없습니다');
  });

  it('정답 예문이 걸리지 않으면 거절한다', () => {
    expect(messageOf(() => normalizeRuleSetDraft(draft({ goodExample: '이 문장에는 규칙이 없다.', badExample: '그러나 결과는 중요하다.' })))).toContain(
      '정답 예문이 이 정규식과 맞지 않습니다',
    );
  });

  it('오답 예문이 걸리면 거절한다', () => {
    expect(messageOf(() => normalizeRuleSetDraft(draft({ badExample: '또한, 이렇게도 쓴다.' })))).toContain(
      '오답 예문이 이 정규식과 맞습니다',
    );
  });

  it('정답과 오답 예문이 같으면 거절한다', () => {
    expect(messageOf(() => normalizeRuleSetDraft(draft({ badExample: ' 또한, 이 결과는 중요하다. ' })))).toContain(
      '정답과 오답 예문이 같습니다',
    );
  });

  it('규칙 이름과 정규식의 길이를 제한한다', () => {
    expect(messageOf(() => normalizeRuleSetDraft(draft({ name: '가'.repeat(41) })))).toContain('규칙 이름은 40자까지');
    expect(messageOf(() => normalizeRuleSetDraft(draft({ pattern: '가'.repeat(121) })))).toContain('정규식은 120자까지');
  });

  it('공유 멤버는 이메일 형식만 받고 중복과 빈 값을 지운다', () => {
    expect(normalizeMemberIds([' A@Example.com ', 'a@example.com', '', 'b@example.com'])).toEqual([
      'a@example.com',
      'b@example.com',
    ]);
    expect(messageOf(() => normalizeMemberIds(['not-an-email']))).toContain('이메일 형식이 아닙니다');
  });
});

describe('사용자 규칙 고치기', () => {
  const record: RuleSetRecord = {
    ...draft(),
    id: 'rule-1',
    ownerId: 'owner-1',
    shared: true,
    memberIds: ['member@example.com'],
    createdAt: 1,
    updatedAt: 2,
  };

  it('저장된 규칙을 폼 값으로 그대로 되돌린다', () => {
    expect(draftFromRule(record)).toEqual(draft());
  });

  it('고친 내용을 저장해도 공유 설정은 그대로 남는다', () => {
    const edit = editFromRule(record, draft({ name: '접속 부사', prescription: '접속 부사를 지웁니다.' }));
    expect(edit).toEqual({
      ...draft({ name: '접속 부사', prescription: '접속 부사를 지웁니다.' }),
      shared: true,
      memberIds: ['member@example.com'],
    });
    expect(normalizeRuleSetEdit(edit)).toMatchObject({ name: '접속 부사', shared: true, memberIds: ['member@example.com'] });
  });

  it('고친 내용도 저장과 같은 검증을 받는다', () => {
    expect(messageOf(() => normalizeRuleSetEdit(editFromRule(record, draft({ badExample: '또한, 걸리는 문장' }))))).toContain(
      '오답 예문이 이 정규식과 맞습니다',
    );
  });
});

describe('사용자 규칙 검사 적용', () => {
  it('정규식에 맞는 곳을 모두 찾고 규칙 이름·처방을 붙인다', () => {
    const rule = toCustomRule({ id: 'abc', ...draft() });
    expect(rule.id).toBe(`${CUSTOM_RULE_PREFIX}abc`);
    expect(rule.name).toBe('접속 부사 쉼표');
    expect(rule.find('또한, 이 결과는 중요하다. 또한, 다음도 그렇다.')).toEqual([
      { start: 0, end: 3 },
      { start: 16, end: 19 },
    ]);
  });

  it('장르를 정한 규칙은 그 장르에서만 걸리고 처방도 그 장르 문구다', () => {
    const rule = toCustomRule({ id: 'abc', ...draft({ genre: '보고서', prescription: '보고서 처방' }) });
    const report = analyze('또한, 이 결과는 중요하다.', '보고서', undefined, [rule]);
    const general = analyze('또한, 이 결과는 중요하다.', '일반', undefined, [rule]);
    expect(report.spans).toHaveLength(1);
    expect(report.spans[0]).toMatchObject({ source: 'custom', name: '접속 부사 쉼표', prescription: '보고서 처방' });
    expect(general.spans).toHaveLength(0);
  });

  it('사용자 규칙이 점수와 걸린 곳에 함께 들어간다', () => {
    const rule = toCustomRule({ id: 'abc', ...draft() });
    const plain = analyze('또한, 이 결과는 중요하다.');
    const withRule = analyze('또한, 이 결과는 중요하다.', '일반', undefined, [rule]);
    expect(withRule.spans.length).toBe(plain.spans.length + 1);
    expect(withRule.score.total).toBe(plain.score.total + 2);
    expect(withRule.spans.find((span) => span.source === 'custom')?.weight).toBe(2);
  });
});
