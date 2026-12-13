import { describe, expect, it } from 'vitest';
import { CheckStoreError, GENERIC_STORE_MESSAGE } from '../src/firebase/errors';
import { CheckValidationError } from '../src/history/checkModel';
import { describeCheckError } from '../src/history/checkRepository';
import { RoundValidationError } from '../src/history/rounds';

function throwingMessage<T extends Error>(error: T): T {
  Object.defineProperty(error, 'message', {
    get() {
      throw new Error('문구 읽기 실패');
    },
  });
  return error;
}

describe('기록 오류 문구 변환의 깨진 오류', () => {
  it('문구를 읽을 때 던지는 오류는 일반 문구로 바꾼다', () => {
    expect(describeCheckError(throwingMessage(new CheckValidationError('title', '제목 문구')))).toBe(GENERIC_STORE_MESSAGE);
    expect(describeCheckError(throwingMessage(new RoundValidationError('회차 문구')))).toBe(GENERIC_STORE_MESSAGE);
    expect(describeCheckError(throwingMessage(new CheckStoreError('not-found')))).toBe(GENERIC_STORE_MESSAGE);
  });

  it('문구가 문자열이 아닌 오류는 일반 문구로 바꾼다', () => {
    const validation = new CheckValidationError('title', '제목 문구');
    Object.defineProperty(validation, 'message', { value: 7 });
    expect(describeCheckError(validation)).toBe(GENERIC_STORE_MESSAGE);
    const store = new CheckStoreError('not-found');
    Object.defineProperty(store, 'message', { value: null });
    expect(describeCheckError(store)).toBe(GENERIC_STORE_MESSAGE);
    const empty = new RoundValidationError('회차 문구');
    Object.defineProperty(empty, 'message', { value: '' });
    expect(describeCheckError(empty)).toBe(GENERIC_STORE_MESSAGE);
  });

  it('검사 자체가 던지는 값은 일반 문구로 바꾼다', () => {
    const proxy = new Proxy(new CheckValidationError('title', '제목 문구'), {
      getPrototypeOf() {
        throw new Error('검사 실패');
      },
      get(target, property) {
        if (property === 'message') throw new Error('읽기 실패');
        return Reflect.get(target, property);
      },
    });
    expect(describeCheckError(proxy)).toBe(GENERIC_STORE_MESSAGE);
  });

  it('정상 오류의 문구는 그대로 둔다', () => {
    expect(describeCheckError(new CheckValidationError('title', '제목을 입력해 주세요.'))).toBe('제목을 입력해 주세요.');
    expect(describeCheckError(new RoundValidationError('회차를 고르세요.'))).toBe('회차를 고르세요.');
    expect(describeCheckError(new CheckStoreError('permission-denied'))).toBe('이 기록에 접근할 권한이 없습니다.');
    expect(describeCheckError(new Error('boom'))).toBe(GENERIC_STORE_MESSAGE);
    expect(describeCheckError(undefined)).toBe(GENERIC_STORE_MESSAGE);
  });
});
