import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreProfileRepository } from '../../src/firebase/firestoreProfileRepository';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const profiles = new FirestoreProfileRepository(facade);
let ownerEmail = '';
let ownerUid = '';
let otherEmail = '';
let otherUid = '';

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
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

function rawFields(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    displayName: '글쓴이',
    defaultGenre: '일반',
    defaultTarget: 'ChatGPT',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

beforeAll(async () => {
  ownerEmail = freshEmail('profile-owner');
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  otherEmail = freshEmail('profile-other');
  otherUid = (await facade.signUp(otherEmail, PASSWORD)).uid;
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('내 프로필 저장', () => {
  it('프로필을 만들고 고쳐 쓴 뒤 다시 읽으면 마지막 값과 처음 만든 시각이 남는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await profiles.save(ownerUid, { displayName: '글쓴이', defaultGenre: '논문', defaultTarget: 'Claude' });
    expect(created).toMatchObject({ displayName: '글쓴이', defaultGenre: '논문', defaultTarget: 'Claude' });
    expect(created.createdAt).toBeGreaterThan(0);

    const updated = await profiles.save(ownerUid, { displayName: '고친 이름', defaultGenre: '보고서', defaultTarget: 'Gemini' });
    expect(updated).toMatchObject({ displayName: '고친 이름', defaultGenre: '보고서', defaultTarget: 'Gemini' });
    expect(updated.createdAt).toBe(created.createdAt);

    const loaded = await profiles.load(ownerUid);
    expect(loaded).toMatchObject({ displayName: '고친 이름', defaultGenre: '보고서', defaultTarget: 'Gemini' });
  });

  it('프로필이 없으면 기본값을 돌려준다', async () => {
    await facade.signIn(otherEmail, PASSWORD);
    expect(await profiles.load(otherUid)).toMatchObject({ displayName: '', defaultGenre: '일반', defaultTarget: 'ChatGPT', createdAt: 0 });
  });
});

describe('프로필 보안 규칙', () => {
  it('남의 프로필은 읽기·쓰기·삭제를 거절한다', async () => {
    await facade.signIn(otherEmail, PASSWORD);
    expect(await denialOf(profiles.load(ownerUid))).toBe('permission-denied');
    expect(await denialOf(profiles.save(ownerUid, { displayName: '가로채기', defaultGenre: '일반', defaultTarget: 'ChatGPT' }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(profiles.remove(ownerUid))).toBe('permission-denied');
  });

  it('만들 때 정해진 필드와 값이 아니면 거절한다', async () => {
    await facade.signIn(otherEmail, PASSWORD);
    const db = await facade.database();
    const ref = doc(db, 'users', otherUid);

    expect(await denialOf(setDoc(ref, rawFields({ extra: true })))).toBe('permission-denied');
    expect(await denialOf(setDoc(ref, rawFields({ defaultGenre: '시' })))).toBe('permission-denied');
    expect(await denialOf(setDoc(ref, rawFields({ defaultTarget: 'GPT' })))).toBe('permission-denied');
    expect(await denialOf(setDoc(ref, rawFields({ displayName: '가'.repeat(41) })))).toBe('permission-denied');
    expect(await denialOf(setDoc(ref, rawFields({ createdAt: 1 })))).toBe('permission-denied');

    await setDoc(ref, rawFields());
    expect((await getDoc(ref)).data()?.displayName).toBe('글쓴이');
  });

  it('고칠 때 만든 시각·소유자·모르는 필드를 바꾸면 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const db = await facade.database();
    const ref = doc(db, 'users', ownerUid);

    expect(await denialOf(updateDoc(ref, { createdAt: 1 }))).toBe('permission-denied');
    expect(await denialOf(updateDoc(ref, { extra: 'x' }))).toBe('permission-denied');
    expect(await denialOf(updateDoc(ref, { displayName: '가'.repeat(41), updatedAt: serverTimestamp() }))).toBe(
      'permission-denied',
    );

    await updateDoc(ref, { defaultTarget: '기타', updatedAt: serverTimestamp() });
    expect((await getDoc(ref)).data()?.defaultTarget).toBe('기타');
  });

  it('비로그인은 프로필을 읽지 못한다', async () => {
    expect(await denialOf(getDoc(doc(await facade.database(), 'users', ownerUid)))).toBe('permission-denied');
  });
});
