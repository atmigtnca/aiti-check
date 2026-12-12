import { describe, expect, it } from 'vitest';
import { CheckStoreError, GENERIC_STORE_MESSAGE } from '../src/firebase/errors';
import { CheckValidationError } from '../src/history/checkModel';
import { describeCheckError } from '../src/history/checkRepository';

describe('검사 기록 오류 문구', () => {
  it('입력 검사 오류는 그 이유를 그대로 보여 준다', () => {
    expect(describeCheckError(new CheckValidationError('title', '제목을 입력해 주세요.'))).toBe('제목을 입력해 주세요.');
  });

  it('저장소 코드는 한국어 안내로 바꾼다', () => {
    expect(describeCheckError(new CheckStoreError('permission-denied'))).toBe('이 기록에 접근할 권한이 없습니다.');
    expect(describeCheckError(new CheckStoreError('not-found'))).toBe('기록을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.');
  });

  it('모르는 오류는 일반 저장 오류 문구로 처리한다', () => {
    expect(describeCheckError(new Error('boom'))).toBe(GENERIC_STORE_MESSAGE);
    expect(describeCheckError(undefined)).toBe(GENERIC_STORE_MESSAGE);
  });
});
