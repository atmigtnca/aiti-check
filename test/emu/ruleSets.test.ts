import process from 'node:process';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { emulatorOrigin } from '../../e2e/support/emulator';
import { addDoc, collection, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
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
let strangerUid = '';
let strangerEmail = '';

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

function editOf(rule: { name: string; pattern: string; prescription: string; genre: RuleSetDraft['genre']; goodExample: string; badExample: string }, shared: boolean, memberIds: string[]) {
  return {
    name: rule.name,
    pattern: rule.pattern,
    prescription: rule.prescription,
    genre: rule.genre,
    goodExample: rule.goodExample,
    badExample: rule.badExample,
    shared,
    memberIds,
  };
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

async function verifyCurrentEmail(email: string): Promise<void> {
  await facade.sendEmailVerification();
  const codes = await fetch(`${emulatorOrigin(process.env)}/emulator/v1/projects/demo-aiti/oobCodes`);
  const body = (await codes.json()) as { oobCodes: { email: string; oobCode: string; requestType: string }[] };
  const code = body.oobCodes.filter((entry) => entry.email === email && entry.requestType === 'VERIFY_EMAIL').at(-1);
  if (!code) throw new Error('인증 코드를 찾지 못했습니다');
  const applied = await fetch(`${emulatorOrigin(process.env)}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-api-key`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ oobCode: code.oobCode }),
  });
  if (!applied.ok) throw new Error('인증 코드 적용에 실패했습니다');
  await facade.reloadCurrentUser();
}

beforeAll(async () => {
  ownerEmail = freshEmail('rule-owner');
  otherEmail = freshEmail('rule-other');
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  await facade.signOut();
  otherUid = (await facade.signUp(otherEmail, PASSWORD)).uid;
  await verifyCurrentEmail(otherEmail);
  await facade.signOut();
  strangerEmail = freshEmail('rule-stranger');
  strangerUid = (await facade.signUp(strangerEmail, PASSWORD)).uid;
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

  it('멤버는 공유 규칙을 읽고 쓰지만 수정과 삭제는 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ name: '공유할 규칙' }));
    const shared = await repository.update(ownerUid, created.id, editOf(created, true, [otherEmail]));
    expect(shared.shared).toBe(true);
    expect(shared.memberIds).toEqual([otherEmail]);

    await facade.signIn(otherEmail, PASSWORD);
    const list = await repository.list(otherUid, otherEmail);
    expect(list.map((rule) => rule.id)).toContain(created.id);
    const db = await facade.database();
    expect((await getDoc(doc(db, 'ruleSets', created.id))).exists()).toBe(true);

    const updateDenied = await repository.update(otherUid, created.id, editOf(created, true, [otherEmail])).catch((caught: unknown) => caught);
    expect(describeRuleSetError(updateDenied)).toBe('이 규칙에 접근할 권한이 없습니다.');
    const deleteDenied = await repository.remove(otherUid, created.id).catch((caught: unknown) => caught);
    expect(describeRuleSetError(deleteDenied)).toBe('이 규칙에 접근할 권한이 없습니다.');
    const forgeDenied = await denialOf(
      updateDoc(doc(db, 'ruleSets', created.id), { memberIds: [otherEmail, 'intruder@example.com'], updatedAt: serverTimestamp() }),
    );
    expect(forgeDenied).toBe('permission-denied');
  });

  it('이메일 인증 전 멤버는 공유 규칙을 읽지 못하고 인증 뒤에 읽는다', async () => {
    const unverifiedEmail = freshEmail('rule-unverified');
    await facade.signUp(unverifiedEmail, PASSWORD);
    await facade.signOut();

    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ name: '인증 전 공유 규칙' }));
    await repository.update(ownerUid, created.id, editOf(created, true, [unverifiedEmail]));

    await facade.signIn(unverifiedEmail, PASSWORD);
    const unverifiedUid = (await facade.currentUser())?.uid ?? '';
    const db = await facade.database();
    expect(await denialOf(getDoc(doc(db, 'ruleSets', created.id)))).toBe('permission-denied');
    expect((await repository.list(unverifiedUid, unverifiedEmail)).map((rule) => rule.id)).not.toContain(created.id);

    await verifyCurrentEmail(unverifiedEmail);
    await facade.signOut();
    await facade.signIn(unverifiedEmail, PASSWORD);
    expect((await getDoc(doc(db, 'ruleSets', created.id))).exists()).toBe(true);
    expect((await repository.list(unverifiedUid, unverifiedEmail)).map((rule) => rule.id)).toContain(created.id);
  });

  it('공유하지 않은 규칙과 비멤버의 읽기를 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const created = await repository.create(ownerUid, draft({ name: '비공개 규칙' }));
    await facade.signOut();
    await facade.signIn(otherEmail, PASSWORD);
    expect((await repository.list(otherUid, otherEmail)).map((rule) => rule.id)).not.toContain(created.id);
    const db = await facade.database();
    expect(await denialOf(getDoc(doc(db, 'ruleSets', created.id)))).toBe('permission-denied');

    await facade.signIn(ownerEmail, PASSWORD);
    await repository.update(ownerUid, created.id, editOf(created, true, [otherEmail]));
    await facade.signIn(strangerEmail, PASSWORD);
    expect((await repository.list(strangerUid, strangerEmail)).map((rule) => rule.id)).not.toContain(created.id);
    expect(await denialOf(getDoc(doc(db, 'ruleSets', created.id)))).toBe('permission-denied');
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
