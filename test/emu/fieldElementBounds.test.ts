import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { type DocumentData, addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreCheckRepository } from '../../src/firebase/firestoreCheckRepository';
import { FirestoreRuleSetRepository } from '../../src/firebase/firestoreRuleSetRepository';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const checks = new FirestoreCheckRepository(facade);
const ruleSets = new FirestoreRuleSetRepository(facade);
let ownerEmail = '';
let ownerUid = '';
let ruleSetId = '';

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

function checkFields(overrides: DocumentData = {}): DocumentData {
  return {
    title: '요소 표본',
    memo: '',
    genre: '일반',
    text: '본문이다.',
    score: 0,
    grade: '낮음',
    hitCount: 1,
    topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1 }],
    archived: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function rawCreateCheck(overrides: DocumentData = {}) {
  const db = await facade.database();
  return addDoc(collection(db, 'users', ownerUid, 'checks'), checkFields(overrides));
}

async function rawUpdateRuleSet(fields: DocumentData) {
  const db = await facade.database();
  return updateDoc(doc(db, 'ruleSets', ruleSetId), fields);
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
  ownerEmail = freshEmail('element-owner');
  ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
  const created = await ruleSets.create(ownerUid, {
    name: '요소 표본 규칙',
    pattern: '또한,',
    prescription: '접속 부사를 지웁니다.',
    genre: '전체',
    goodExample: '또한, 이 결과는 중요하다.',
    badExample: '그러나 결과는 중요하다.',
  });
  ruleSetId = created.id;
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('Firestore 보안 규칙: 기록 요소 필드', () => {
  it('알맞은 걸린 항목은 받고 요소 모양이 어긋난 것은 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const accepted = await rawCreateCheck();
    expect(accepted.id).toBeTruthy();
    expect(await denialOf(rawCreateCheck({ topHits: ['문자열 항목'] }))).toBe('permission-denied');
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식' }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1, extra: true }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: '', label: '이중 수식', sentence: 1 }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: '가'.repeat(65), label: '이중 수식', sentence: 1 }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '', sentence: 1 }] }))).toBe('permission-denied');
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '가'.repeat(201), sentence: 1 }] }))).toBe(
      'permission-denied',
    );
  });

  it('문장 번호가 정수가 아니거나 범위를 벗어나면 거절하고 경계는 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: -1 }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 20_001 }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: '1' }] }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1.5 }] }))).toBe(
      'permission-denied',
    );
    const boundary = await rawCreateCheck({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 20_000 }] });
    expect(boundary.id).toBeTruthy();
    const record = await checks.get(ownerUid, boundary.id);
    expect(record?.topHits).toEqual([{ ruleId: 'A-2', label: '이중 수식', sentence: 20_000 }]);
  });

  it('걸린 항목이 9개인 기록은 저장하고 10개인 기록은 거절한다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    const hits = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ ruleId: 'A-2', label: '이중 수식', sentence: index + 1 }));
    const accepted = await rawCreateCheck({ topHits: hits(9) });
    expect(accepted.id).toBeTruthy();
    expect(await denialOf(rawCreateCheck({ topHits: hits(10) }))).toBe('permission-denied');
  });
});

describe('Firestore 보안 규칙: 공유 멤버 요소 필드', () => {
  it('이메일이 아닌 멤버는 거절하고 알맞은 멤버는 받는다', async () => {
    await facade.signIn(ownerEmail, PASSWORD);
    await rawUpdateRuleSet({ shared: true, memberIds: ['member@example.com'], updatedAt: serverTimestamp() });
    expect(await denialOf(rawUpdateRuleSet({ memberIds: [123], updatedAt: serverTimestamp() }))).toBe('permission-denied');
    expect(await denialOf(rawUpdateRuleSet({ memberIds: [{ email: 'member@example.com' }], updatedAt: serverTimestamp() }))).toBe(
      'permission-denied',
    );
    expect(await denialOf(rawUpdateRuleSet({ memberIds: [''], updatedAt: serverTimestamp() }))).toBe('permission-denied');
    expect(await denialOf(rawUpdateRuleSet({ memberIds: ['가'.repeat(513)], updatedAt: serverTimestamp() }))).toBe(
      'permission-denied',
    );
    await rawUpdateRuleSet({ memberIds: [], updatedAt: serverTimestamp() });
  });
});
