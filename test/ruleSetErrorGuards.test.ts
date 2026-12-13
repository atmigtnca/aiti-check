import { describe, expect, it } from 'vitest';
import { CheckStoreError } from '../src/firebase/errors';
import { RuleSetValidationError } from '../src/rules/ruleSetModel';
import { describeRuleSetError } from '../src/rules/ruleSetRepository';

const RULE_SET_GENERIC = '규칙을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';

describe('규칙 오류 문구 변환', () => {
  it('코드 접두사가 붙은 권한 오류도 규칙 권한 문장으로 준다', () => {
    expect(describeRuleSetError(new CheckStoreError('permission-denied', 'load'))).toBe('이 규칙에 접근할 권한이 없습니다.');
    expect(describeRuleSetError(new CheckStoreError('firestore/permission-denied', 'load'))).toBe(
      '이 규칙에 접근할 권한이 없습니다.',
    );
    const coded = Object.assign(new Error('Missing or insufficient permissions.'), {
      code: 'firestore/permission-denied',
    });
    expect(describeRuleSetError(coded)).toBe('이 규칙에 접근할 권한이 없습니다.');
  });

  it('알려진 코드와 입력 오류는 종전 문장을 유지한다', () => {
    expect(describeRuleSetError(new CheckStoreError('unavailable', 'load'))).toBe(
      '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    );
    expect(describeRuleSetError(new RuleSetValidationError('name', '이름을 입력해 주세요.'))).toBe('이름을 입력해 주세요.');
  });

  it('기록 문구가 새지 않고 문구 읽기가 던지면 일반 문장으로 돌아간다', () => {
    expect(describeRuleSetError(new CheckStoreError('not-found', 'load'))).toBe(
      '규칙을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.',
    );
    expect(describeRuleSetError(new CheckStoreError('unknown', 'save'))).toBe(RULE_SET_GENERIC);
    const throwingStore = new CheckStoreError('unavailable', 'load');
    Object.defineProperty(throwingStore, 'message', {
      get() {
        throw new Error('boom');
      },
    });
    expect(describeRuleSetError(throwingStore)).toBe('네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    const throwingValidation = new RuleSetValidationError('name', '이름을 입력해 주세요.');
    Object.defineProperty(throwingValidation, 'message', {
      get() {
        throw new Error('boom');
      },
    });
    expect(describeRuleSetError(throwingValidation)).toBe(RULE_SET_GENERIC);
    expect(describeRuleSetError(new Error('Network request failed'))).toBe(RULE_SET_GENERIC);
    expect(describeRuleSetError(null)).toBe(RULE_SET_GENERIC);
  });
});
