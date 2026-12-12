import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import {
  DEFAULT_PROFILE,
  frequentRules,
  MAX_DISPLAY_NAME_LENGTH,
  normalizeProfile,
  profileFromStored,
} from '../src/profile/profileModel';

function summary(overrides: Partial<CheckSummary> = {}): CheckSummary {
  return {
    id: 'c1',
    title: '기록',
    memo: '',
    genre: '일반',
    score: 1,
    grade: '낮음',
    hitCount: 0,
    topHits: [],
    archived: false,
    createdAt: 1,
    ...overrides,
  };
}

describe('프로필 입력', () => {
  it('표시 이름의 앞뒤 공백을 버리고 모르는 장르·대상은 기본값으로 바꾼다', () => {
    expect(normalizeProfile({ displayName: '  글쓴이  ', defaultGenre: '없음', defaultTarget: '없음' })).toEqual({
      displayName: '글쓴이',
      defaultGenre: DEFAULT_PROFILE.defaultGenre,
      defaultTarget: DEFAULT_PROFILE.defaultTarget,
    });
  });

  it('값이 없으면 기본값을 그대로 쓴다', () => {
    expect(normalizeProfile({})).toEqual(DEFAULT_PROFILE);
  });

  it('표시 이름이 한도를 넘으면 거절한다', () => {
    const name = '가'.repeat(MAX_DISPLAY_NAME_LENGTH + 1);
    expect(() => normalizeProfile({ displayName: name })).toThrow('표시 이름은 40자까지 쓸 수 있습니다.');
    expect(normalizeProfile({ displayName: name.slice(1) }).displayName).toHaveLength(MAX_DISPLAY_NAME_LENGTH);
  });

  it('저장 문서의 시각을 숫자로 읽고 깨진 값은 0으로 둔다', () => {
    const fields = profileFromStored({ displayName: '글쓴이', defaultGenre: '논문', defaultTarget: 'Claude', createdAt: 10, updatedAt: 20 });
    expect(fields).toEqual({ displayName: '글쓴이', defaultGenre: '논문', defaultTarget: 'Claude', createdAt: 10, updatedAt: 20 });
    expect(profileFromStored({ createdAt: '어제' }).createdAt).toBe(0);
    expect(profileFromStored(null).displayName).toBe('');
  });
});

describe('자주 걸린 규칙', () => {
  it('기록의 상위 항목을 규칙별로 세어 많은 순서로 상위 5개만 남긴다', () => {
    const records = [
      summary({ topHits: [{ ruleId: 'A-1', label: '이중 수식', sentence: 1 }, { ruleId: 'B-2', label: '번역투', sentence: 2 }] }),
      summary({ topHits: [{ ruleId: 'A-1', label: '이중 수식', sentence: 1 }] }),
      summary({ topHits: [{ ruleId: 'C-3', label: '열거', sentence: 1 }] }),
      summary({ topHits: [{ ruleId: 'D-4', label: '추측', sentence: 1 }] }),
      summary({ topHits: [{ ruleId: 'E-5', label: '피동', sentence: 1 }] }),
      summary({ topHits: [{ ruleId: 'F-6', label: '평가', sentence: 1 }] }),
    ];
    expect(frequentRules(records)).toEqual([
      { ruleId: 'A-1', name: '이중 수식', count: 2 },
      { ruleId: 'B-2', name: '번역투', count: 1 },
      { ruleId: 'C-3', name: '열거', count: 1 },
      { ruleId: 'D-4', name: '추측', count: 1 },
      { ruleId: 'E-5', name: '피동', count: 1 },
    ]);
  });

  it('저장한 기록이 없으면 빈 목록이다', () => {
    expect(frequentRules([])).toEqual([]);
    expect(frequentRules([summary()])).toEqual([]);
  });
});
