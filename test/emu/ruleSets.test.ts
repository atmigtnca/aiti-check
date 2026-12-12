import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { collection, doc, getDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreRuleSetRepository } from '../../src/firebase/firestoreRuleSetRepository';
import type { RuleSetDraft } from '../../src/rules/ruleSetModel';
import { describeRuleSetError } from '../../src/rules/ruleSetRepository';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const repository = new FirestoreRuleSetRepository(facade);
let ownerUid = '';
let ownerEmail = '';
let otherUid = '';
let otherEmail = '';

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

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

function rawRuleSet(overrides: Record<string, unknown> = {}) {
  return {
    ownerId: ownerUid,
    name: '규칙 표본',
    pattern: '또한,',
    prescription: '처방',
    genre: '전체',
    goodExample: '또한, 이 결과는 중요하다.',
    badExample: '그러나 결과는 중요하다.',
    shared: false,
    memberIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function denialOf(action: Promise<unknown>): Promise<string> {
  const error: unknown = await action.then(
    () => null,
    (caught: unknown) => caught,
  );
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code;
  return '';
}

beforeAll(async () => {
  ownerEmail = freshEmail('rule-owner');
  otherEmail = freshEmail('rule-other');
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  await facade.signOut();
  otherUid = (await facade.signUp(otherEmail, PASSWORD)).uid;
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('Firestore 보안 규칙: 규칙 묶음', () => {
  it('주인은 규칙 묶음을 만들고 자기 목록에서 읽는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft());
    expect(created.ownerId).toBe(ownerUid);
    expect(created.shared).toBe(false);
    expect(created.memberIds).toEqual([]);
    const list = await repository.list(ownerUid, ownerEmail);
    expect(list.map((rule) => rule.id)).toContain(created.id);
  });

  it('다른 사용자와 비로그인은 규칙 묶음을 읽지 못한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft());
    await facade.signOut();
    await facade.signIn(otherEmail, PASSWORD);
    expect(await repository.list(otherUid, otherEmail)).toHaveLength(0);
    const db = await facade.database();
    expect(await denialOf(getDoc(doc(db, 'ruleSets', created.id)))).toBe('permission-denied');
    await facade.signOut();
    expect(await denialOf(getDoc(doc(db, 'ruleSets', created.id)))).toBe('permission-denied');
  });

  it('규칙이 아는 필드와 길이만 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const db = await facade.database();
    const sets = collection(db, 'ruleSets');
    expect(await denialOf(addDoc(sets, rawRuleSet({ name: '가'.repeat(41) })))).toBe('permission-denied');
    expect(await denialOf(addDoc(sets, rawRuleSet({ genre: '소설' })))).toBe('permission-denied');
    expect(await denialOf(addDoc(sets, rawRuleSet({ memberIds: ['a@example.com'] })))).toBe('permission-denied');
    expect(await denialOf(addDoc(sets, rawRuleSet({ extra: true })))).toBe('permission-denied');
    expect(await denialOf(addDoc(sets, rawRuleSet({ ownerId: otherUid })))).toBe('permission-denied');
  });

  it('다른 사용자는 규칙 묶음을 지우지 못한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft());
    await facade.signIn(otherEmail, PASSWORD);
    const denied = await repository.remove(otherUid, created.id).catch((caught: unknown) => caught);
    expect(describeRuleSetError(denied)).toBe('이 규칙에 접근할 권한이 없습니다.');
    await facade.signIn(ownerEmail, PASSWORD);
    await repository.remove(ownerUid, created.id);
    expect((await repository.list(ownerUid, ownerEmail)).map((rule) => rule.id)).not.toContain(created.id);
  });
});
