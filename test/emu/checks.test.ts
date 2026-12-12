import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreCheckRepository } from '../../src/firebase/firestoreCheckRepository';
import { type CheckDraft, CheckValidationError, defaultTitle } from '../../src/history/checkModel';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const repository = new FirestoreCheckRepository(facade);
let ownerUid = '';
let ownerEmail = '';
let otherUid = '';
let otherEmail = '';

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

function draft(overrides: Partial<CheckDraft> = {}): CheckDraft {
  return {
    genre: '보고서',
    text: '본 연구는 다음과 같은 목적을 가진다. 매우 중요한 결과를 확인하였다.',
    score: 2.4,
    grade: '보통',
    hitCount: 2,
    topHits: [
      { ruleId: 'A-2', label: '이중 수식', sentence: 1 },
      { ruleId: 'C-11', label: '결론 상투구', sentence: 2 },
    ],
    ...overrides,
  };
}

async function pause(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

beforeAll(async () => {
  ownerEmail = freshEmail('owner');
  otherEmail = freshEmail('other');
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  await facade.signOut();
  otherUid = (await facade.signUp(otherEmail, PASSWORD)).uid;
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('에뮬레이터 검사 기록', () => {
  it('만든 기록을 get으로 그대로 읽는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ title: '첫 기록', memo: '메모' }));
    const fetched = await repository.get(ownerUid, created.id);
    expect(fetched).toEqual(created);
    expect(fetched?.text).toContain('본 연구는');
    expect(fetched?.topHits[0]).toEqual({ ruleId: 'A-2', label: '이중 수식', sentence: 1 });
    expect(fetched?.archived).toBe(false);
  });

  it('목록은 만든 시각이 늦은 것부터 준다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const ids: string[] = [];
    for (const title of ['가', '나', '다']) {
      ids.push((await repository.create(ownerUid, draft({ title }))).id);
      await pause(30);
    }
    const titles = (await repository.list(ownerUid)).map((entry) => entry.title);
    expect(titles.slice(0, 3)).toEqual(['다', '나', '가']);
    expect((await repository.list(ownerUid))[0].id).toBe(ids[2]);
  });

  it('update는 제목·메모만 바꾸고 updatedAt을 새로 쓴다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ title: '수정 전', memo: '옛 메모' }));
    await pause(30);
    const updated = await repository.update(ownerUid, created.id, { title: '수정 후', memo: '새 메모' });
    expect(updated.title).toBe('수정 후');
    expect(updated.memo).toBe('새 메모');
    expect(updated.updatedAt).toBeGreaterThan(created.updatedAt);
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.text).toBe(created.text);
    expect(updated.score).toBe(created.score);
    expect(updated.grade).toBe(created.grade);
    expect(updated.hitCount).toBe(created.hitCount);
    expect(updated.topHits).toEqual(created.topHits);
  });

  it('remove 뒤에는 get이 없다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ title: '지울 기록' }));
    await repository.remove(ownerUid, created.id);
    expect(await repository.get(ownerUid, created.id)).toBeNull();
  });

  it('20,000자를 넘는 원문은 저장하지 않는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const before = (await repository.list(ownerUid)).length;
    const error: unknown = await repository.create(ownerUid, draft({ text: '가'.repeat(20_001) })).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CheckValidationError);
    expect(error instanceof Error ? error.message : '').toBe('원문이 20,000자를 넘어 저장할 수 없습니다.');
    expect((await repository.list(ownerUid)).length).toBe(before);
  });

  it('제목을 비우면 원문 앞 30자로 저장한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const text = '가나다라마바사아자차카타파하가나다라마바사아자차카타파하 그리고 더 긴 원문';
    const created = await repository.create(ownerUid, draft({ text }));
    expect(created.title).toBe(defaultTitle(text));
    expect(created.title.length).toBe(30);
  });

  it('다른 사용자의 기록 경로는 권한 오류로 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ title: '남의 기록' }));
    await facade.signIn(otherEmail, PASSWORD);
    const error: unknown = await repository.get(ownerUid, created.id).catch((caught: unknown) => caught);
    expect(error instanceof Error ? error.message : '').toBe('이 기록에 접근할 권한이 없습니다.');
    expect(otherUid).toBe((await facade.currentUser())?.uid);
  });
});
