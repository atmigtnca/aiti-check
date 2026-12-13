import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { type DocumentData, addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreCheckRepository } from '../../src/firebase/firestoreCheckRepository';
import { type CheckDraft } from '../../src/history/checkModel';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const repository = new FirestoreCheckRepository(facade);
let ownerEmail = '';
let ownerUid = '';
let ownerCheckId = '';

function freshEmail(): string {
  return `rules-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

function draft(overrides: Partial<CheckDraft> = {}): CheckDraft {
  return {
    title: '규칙 표본',
    memo: '',
    genre: '일반',
    text: '본문이다.',
    score: 0,
    grade: '낮음',
    hitCount: 0,
    topHits: [],
    ...overrides,
  };
}

function rawFields(overrides: DocumentData = {}): DocumentData {
  return {
    title: '규칙 표본',
    memo: '',
    genre: '일반',
    text: '본문이다.',
    score: 0,
    grade: '낮음',
    hitCount: 0,
    topHits: [],
    archived: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function rawCreate(overrides: DocumentData = {}) {
  const db = await facade.database();
  return addDoc(collection(db, 'users', ownerUid, 'checks'), rawFields(overrides));
}

async function rawUpdate(fields: DocumentData) {
  const db = await facade.database();
  return updateDoc(doc(db, 'users', ownerUid, 'checks', ownerCheckId), fields);
}

async function denialOf(action: Promise<unknown>): Promise<string> {
  const error: unknown = await action.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).not.toBeNull();
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code;
  return '';
}

beforeAll(async () => {
  ownerEmail = freshEmail();
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  ownerCheckId = (await repository.create(ownerUid, draft())).id;
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('Firestore 보안 규칙: 접근', () => {
  it('비로그인은 읽기와 쓰기를 거절한다', async () => {
    await expect(repository.get(ownerUid, ownerCheckId)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
    expect(await denialOf(rawCreate({ title: '비로그인' }))).toBe('permission-denied');
  });

  it('비로그인은 삭제도 거절한다', async () => {
    await expect(repository.remove(ownerUid, ownerCheckId)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
  });

  it('주인은 20,000자 원문과 500자 메모를 저장할 수 있다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(
      ownerUid,
      draft({ title: '가'.repeat(80), memo: '나'.repeat(500), text: '다'.repeat(20_000) }),
    );
    expect(created.text).toHaveLength(20_000);
    expect(created.title).toHaveLength(80);
    expect(created.memo).toHaveLength(500);
  });
});

describe('Firestore 보안 규칙: 만들기', () => {
  it('규칙이 아는 필드만 정해진 길이·열거로 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    expect(await denialOf(rawCreate({ title: '가'.repeat(81) }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ memo: '나'.repeat(501) }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ text: '다'.repeat(20_001) }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ text: '' }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ genre: '소설' }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ grade: '중간' }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ score: '높음' }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ hitCount: -1 }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ archived: '아니오' }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: Array.from({ length: 11 }, () => ({ ruleId: 'A-2', label: 'x', sentence: 1 })) }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ extra: true }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ createdAt: 1 }))).toBe('permission-denied');
  });

  it('필드가 빠지면 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const db = await facade.database();
    const missing = rawFields();
    delete missing.memo;
    expect(await denialOf(addDoc(collection(db, 'users', ownerUid, 'checks'), missing))).toBe('permission-denied');
  });

  it('걸린 항목이 정해진 모양이 아니면 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const hit = { ruleId: 'A-2', label: '이중 수식', sentence: 1 };
    expect(await denialOf(rawCreate({ topHits: ['문자열 항목'] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ...hit, extra: true }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ruleId: 'A-2', label: '이중 수식' }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ...hit, sentence: -1 }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ...hit, sentence: 1.5 }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ...hit, sentence: '1' }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ...hit, ruleId: 2 }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreate({ topHits: [{ ...hit, label: '가'.repeat(121) }] }))).toBe('permission-denied');
    const ref = await rawCreate({ topHits: [hit] });
    expect(ref.id).toBeTruthy();
  });

  it('주인이 만든 정상 문서는 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const ref = await rawCreate({ title: '직접 쓴 정상 문서' });
    expect(ref.id).toBeTruthy();
  });
});

describe('Firestore 보안 규칙: 수정', () => {
  it('제목·메모·수정 시각만 바꿀 수 있다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    expect(await denialOf(rawUpdate({ text: '바뀐 원문' }))).toBe('permission-denied');
    expect(await denialOf(rawUpdate({ score: 99 }))).toBe('permission-denied');
    expect(await denialOf(rawUpdate({ createdAt: serverTimestamp() }))).toBe('permission-denied');
    expect(await denialOf(rawUpdate({ archived: true }))).toBe('permission-denied');
    expect(await denialOf(rawUpdate({ extra: 1 }))).toBe('permission-denied');
  });

  it('수정 시각을 함께 쓰지 않으면 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    expect(await denialOf(rawUpdate({ title: '시각 없는 수정' }))).toBe('permission-denied');
  });

  it('길이를 넘는 제목·메모는 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    expect(await denialOf(rawUpdate({ title: '가'.repeat(81), updatedAt: serverTimestamp() }))).toBe('permission-denied');
    expect(await denialOf(rawUpdate({ memo: '나'.repeat(501), updatedAt: serverTimestamp() }))).toBe('permission-denied');
  });

  it('보관하면 이후 제목·메모 수정을 거절하고 삭제는 허락한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ title: '보관할 기록' }));
    const archived = await repository.archive(ownerUid, created.id);
    expect(archived.archived).toBe(true);
    await expect(repository.update(ownerUid, created.id, { title: '바꾼 제목', memo: '' })).rejects.toThrow(
      '이 기록에 접근할 권한이 없습니다.',
    );
    await expect(repository.archive(ownerUid, created.id)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
    await repository.remove(ownerUid, created.id);
    expect(await repository.get(ownerUid, created.id)).toBeNull();
  });

  it('처음부터 보관 상태로 만드는 문서는 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    expect(await denialOf(rawCreate({ archived: true }))).toBe('permission-denied');
  });

  it('제목·메모를 정상 범위로 바꾸면 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    await rawUpdate({ title: '새 제목', memo: '새 메모', updatedAt: serverTimestamp() });
    const record = await repository.get(ownerUid, ownerCheckId);
    expect(record?.title).toBe('새 제목');
    expect(record?.memo).toBe('새 메모');
  });
});
