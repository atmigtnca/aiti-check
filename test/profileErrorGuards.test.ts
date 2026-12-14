import { describe, expect, it } from 'vitest';
import { CheckStoreError } from '../src/firebase/errors';
import { AuthError } from '../src/firebase/errors';
import { ProfileValidationError } from '../src/profile/profileModel';
import { describeProfileError } from '../src/profile/profileRepository';

const PROFILE_GENERIC = '프로필을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';

describe('프로필 오류 문구 변환', () => {
  it('영어 원문 오류는 그대로 내보내지 않고 한국어 문장으로 바꾼다', () => {
    expect(describeProfileError(new Error('Missing or insufficient permissions.'))).toBe(PROFILE_GENERIC);
    expect(describeProfileError(new Error(''))).toBe(PROFILE_GENERIC);
  });

  it('코드가 붙은 오류는 코드로 골라 프로필에 맞는 한국어 문장을 준다', () => {
    const coded = Object.assign(new Error('Missing or insufficient permissions.'), {
      code: 'firestore/permission-denied',
    });
    expect(describeProfileError(coded)).toBe('프로필에 접근할 권한이 없습니다.');
    expect(describeProfileError(new CheckStoreError('permission-denied', 'save'))).toBe('프로필에 접근할 권한이 없습니다.');
    expect(describeProfileError(new CheckStoreError('firestore/permission-denied', 'save'))).toBe(
      '프로필에 접근할 권한이 없습니다.',
    );
    expect(describeProfileError(new CheckStoreError('unavailable', 'load'))).toBe(
      '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    );
  });

  it('이미 한국어인 오류 문구와 입력 오류 문구는 그대로 준다', () => {
    expect(describeProfileError(new Error('로그인이 필요합니다.'))).toBe('로그인이 필요합니다.');
    expect(describeProfileError(new ProfileValidationError('displayName', '표시 이름은 20자까지 쓸 수 있습니다.'))).toBe(
      '표시 이름은 20자까지 쓸 수 있습니다.',
    );
    expect(describeProfileError(new AuthError('auth/network-request-failed'))).toBe(
      '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    );
  });

  it('문구와 코드를 읽을 때 던지는 오류와 깨진 값에서는 일반 문장으로 돌아간다', () => {
    const throwingMessage = Object.defineProperty(new Error('x'), 'message', {
      get() {
        throw new Error('boom');
      },
    });
    expect(describeProfileError(throwingMessage)).toBe(PROFILE_GENERIC);
    const throwingCode = Object.defineProperty(new Error('x'), 'code', {
      get() {
        throw new Error('boom');
      },
    });
    expect(describeProfileError(throwingCode)).toBe(PROFILE_GENERIC);
    const numberMessage = Object.defineProperty(new Error('x'), 'message', { value: 42 });
    expect(describeProfileError(numberMessage)).toBe(PROFILE_GENERIC);
    expect(describeProfileError(null)).toBe(PROFILE_GENERIC);
    expect(describeProfileError('그냥 문자열')).toBe(PROFILE_GENERIC);
    expect(describeProfileError(undefined)).toBe(PROFILE_GENERIC);
  });
});
