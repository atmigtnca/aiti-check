import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreCheckRepository } from '../../src/firebase/firestoreCheckRepository';
import type { CheckDraft } from '../../src/history/checkModel';
import { roundDraftOf } from '../../src/history/rounds';
import { compare } from '../../src/compare/engineCompare';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const repository = new FirestoreCheckRepository(facade);
let ownerUid = '';
let ownerEmail = '';
let otherUid = '';
let otherEmail = '';
let checkId = '';

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

function draft(): CheckDraft {
  return {
    title: '회차 표본',
    memo: '',
    genre: '일반',
    text: '이 문제에 있어 중요하다. 설계에 있어서 핵심이다.',
    score: 1,
    grade: '보통',
    hitCount: 2,
    topHits: [],
  };
}

function roundFields(overrides: Record<string, unknown> = {}) {
  return {
    text: '이 문제에서 중요하다. 설계에서 핵심이다.',
    beforeScore: 1.2,
    afterScore: 0.4,
    scoreDelta: -0.8,
    changeRate: 0.2,
    changeRateEstimated: false,
    changeLevel: '정상',
    improved: true,
    createdAt: serverTimestamp(),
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
  ownerEmail = freshEmail('round-owner');
  otherEmail = freshEmail('round-other');
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  checkId = (await repository.create(ownerUid, draft())).id;
  await facade.signOut();
  otherUid = (await facade.signUp(otherEmail, PASSWORD)).uid;
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('Firestore 보안 규칙: 2차 비교 회차', () => {
  it('주인은 비교 회차를 저장하고 원래 순서대로 읽는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const comparison = compare(draft().text, '이 문제에서 중요하다. 설계에서 핵심이다.', '일반');
    const saved = await repository.saveRound(ownerUid, checkId, roundDraftOf(comparison, '이 문제에서 중요하다. 설계에서 핵심이다.'));
    expect(saved.beforeScore).toBe(comparison.before.score.per100);
    expect(saved.changeLevel).toBe(comparison.changeLevel);
    const list = await repository.listRounds(ownerUid, checkId);
    expect(list.map((round) => round.id)).toContain(saved.id);
  });

  it('주인은 회차를 지울 수 있고 지운 회차는 목록에서 빠진다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const comparison = compare(draft().text, '이 문제에서 중요하다. 설계에서 핵심이다.', '일반');
    const saved = await repository.saveRound(ownerUid, checkId, roundDraftOf(comparison, '이 문제에서 중요하다. 설계에서 핵심이다.'));
    await repository.removeRound(ownerUid, checkId, saved.id);
    const list = await repository.listRounds(ownerUid, checkId);
    expect(list.map((round) => round.id)).not.toContain(saved.id);
  });

  it('다른 사용자와 비로그인은 회차를 지우지 못한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const saved = await repository.saveRound(ownerUid, checkId, roundDraftOf(compare(draft().text, '고친 글이다.'), '고친 글이다.'));
    await facade.signOut();
    await facade.signIn(otherEmail, PASSWORD);
    await expect(repository.removeRound(ownerUid, checkId, saved.id)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
    await facade.signOut();
    await expect(repository.removeRound(ownerUid, checkId, saved.id)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
    await facade.signIn(ownerEmail, PASSWORD);
    expect((await repository.listRounds(ownerUid, checkId)).map((round) => round.id)).toContain(saved.id);
  });

  it('다른 사용자와 비로그인은 회차를 읽거나 쓰지 못한다', async () => {
    await facade.signIn(otherEmail, PASSWORD);
    await expect(repository.listRounds(ownerUid, checkId)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
    const draftRound = roundDraftOf(compare(draft().text, '고친 글이다.'), '고친 글이다.');
    await expect(repository.saveRound(ownerUid, checkId, draftRound)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
    await facade.signOut();
    await expect(repository.listRounds(ownerUid, checkId)).rejects.toThrow('이 기록에 접근할 권한이 없습니다.');
  });

  it('규칙이 아는 회차 필드와 범위만 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const db = await facade.database();
    const rounds = collection(db, 'users', ownerUid, 'checks', checkId, 'rounds');
    expect(await denialOf(addDoc(rounds, roundFields({ changeRate: 2 })))).toBe('permission-denied');
    expect(await denialOf(addDoc(rounds, roundFields({ changeLevel: '모름' })))).toBe('permission-denied');
    expect(await denialOf(addDoc(rounds, roundFields({ text: '' })))).toBe('permission-denied');
    expect(await denialOf(addDoc(rounds, roundFields({ extra: true })))).toBe('permission-denied');
    expect(await denialOf(addDoc(rounds, roundFields({ createdAt: 1 })))).toBe('permission-denied');
  });
});
