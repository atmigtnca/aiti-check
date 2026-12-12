import { describe, expect, it } from 'vitest';
import { memberEmails, RuleShareError } from '../src/rules/ruleSharing';

const OWNER = 'owner@example.com';

describe('규칙 공유 대상', () => {
  it('쉼표로 나눈 주소의 앞뒤 공백을 지우고 적은 순서를 지킨다', () => {
    expect(memberEmails(' a@example.com , b@example.com ', OWNER)).toEqual(['a@example.com', 'b@example.com']);
  });

  it('같은 주소를 대소문자만 다르게 두 번 적으면 한 번만 남긴다', () => {
    expect(memberEmails('a@example.com, A@Example.com, b@example.com', OWNER)).toEqual(['a@example.com', 'b@example.com']);
  });

  it('이메일 형식이 아닌 값은 어느 값인지 짚어 거절한다', () => {
    expect(() => memberEmails('a@example.com, 메일주소', OWNER)).toThrow(new RuleShareError('‘메일주소’는 이메일 주소 형식이 아닙니다.'));
    expect(() => memberEmails('domain.example.com', OWNER)).toThrow(RuleShareError);
  });

  it('내 계정 주소는 공유 대상에서 거절한다', () => {
    expect(() => memberEmails('Owner@Example.com', OWNER)).toThrow(RuleShareError);
  });

  it('공유 대상은 열 명까지만 받는다', () => {
    const ten = Array.from({ length: 10 }, (_, index) => `m${index}@example.com`).join(',');
    expect(memberEmails(ten, OWNER)).toHaveLength(10);
    expect(() => memberEmails(`${ten},m10@example.com`, OWNER)).toThrow('공유 대상은 10명까지 정할 수 있습니다.');
  });

  it('주소가 없으면 공유를 해제하는 빈 목록이다', () => {
    expect(memberEmails('  ,  ', OWNER)).toEqual([]);
  });
});
