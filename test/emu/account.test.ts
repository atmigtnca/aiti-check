import { collection, getDocs } from 'firebase/firestore';
import { afterEach, describe, expect, it } from 'vitest';
import { purgeAndDeleteAccount } from '../../src/auth/accountDeletion';
import { FirebaseFacade } from '../../src/firebase/facade';
import { FirestoreCheckRepository } from '../../src/firebase/firestoreCheckRepository';
import { FirestoreProfileRepository } from '../../src/firebase/firestoreProfileRepository';
import { FirestoreRuleSetRepository } from '../../src/firebase/firestoreRuleSetRepository';
import type { CheckDraft } from '../../src/history/checkModel';
import type { RoundDraft } from '../../src/history/rounds';
import type { RuleSetDraft } from '../../src/rules/ruleSetModel';

const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
const checks = new FirestoreCheckRepository(facade);
const ruleSets = new FirestoreRuleSetRepository(facade);
const profiles = new FirestoreProfileRepository(facade);

function freshEmail(tag: string): string {
  return `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

function draft(overrides: Partial<CheckDraft> = {}): CheckDraft {
  return {
    genre: '보고서',
    text: '본 연구는 다음과 같은 목적을 가진다.',
    score: 2.4,
    grade: '보통',
    hitCount: 1,
    topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1 }],
    ...overrides,
  };
}

const ROUND: RoundDraft = {
  text: '본 연구의 목적은 분명하다.',
  beforeScore: 2.4,
  afterScore: 1.2,
  scoreDelta: -1.2,
  changeRate: 0.3,
  changeRateEstimated: false,
  changeLevel: '정상',
  improved: true,
};

const RULE: RuleSetDraft = {
  name: '지울 규칙',
  pattern: '또한,',
  prescription: '문장을 나눕니다.',
  genre: '전체',
  goodExample: '또한, 이것은 예시다.',
  badExample: '그러나 이것은 예시다.',
};

afterEach(async () => {
  await facade.signOut();
});

describe('계정 데이터 지우기', () => {
  it('내 기록·회차·규칙만 지우고 남의 것은 남긴다', async () => {
    const ownerEmail = freshEmail('purge-owner');
    const otherEmail = freshEmail('purge-other');
    const ownerUid = (await facade.signUp(ownerEmail, PASSWORD)).uid;
    const kept = await checks.create(ownerUid, draft({ title: '지울 기록' }));
    await checks.create(ownerUid, draft({ title: '지울 기록 둘' }));
    await checks.saveRound(ownerUid, kept.id, ROUND);
    await ruleSets.create(ownerUid, RULE);
    await facade.signOut();

    const otherUid = (await facade.signUp(otherEmail, PASSWORD)).uid;
    const keptCheck = await checks.create(otherUid, draft({ title: '남길 기록' }));
    await ruleSets.create(otherUid, { ...RULE, name: '남길 규칙' });
    await facade.signOut();

    await facade.signIn(ownerEmail, PASSWORD);
    await checks.removeAll(ownerUid);
    await ruleSets.removeOwned(ownerUid);
    expect(await checks.list(ownerUid)).toEqual([]);
    expect(await ruleSets.list(ownerUid, ownerEmail)).toEqual([]);
    const db = await facade.database();
    const rounds = await getDocs(collection(db, 'users', ownerUid, 'checks', kept.id, 'rounds'));
    expect(rounds.empty).toBe(true);
    await facade.signOut();

    await facade.signIn(otherEmail, PASSWORD);
    expect((await checks.list(otherUid)).map((record) => record.id)).toEqual([keptCheck.id]);
    expect((await ruleSets.list(otherUid, otherEmail)).map((record) => record.name)).toEqual(['남길 규칙']);
  });

  it('계정을 지우면 같은 자격으로 다시 로그인할 수 없다', async () => {
    const email = freshEmail('delete');
    const password = 'secret123';
    const uid = (await facade.signUp(email, password)).uid;
    await checks.create(uid, draft({ title: '사라질 기록' }));
    await profiles.save(uid, { displayName: '지워질 이름', defaultGenre: '일반', defaultTarget: 'ChatGPT' });
    await purgeAndDeleteAccount({
      uid,
      email,
      password,
      purgeChecks: (target) => checks.removeAll(target),
      purgeRuleSets: (target) => ruleSets.removeOwned(target),
      purgeProfile: (target) => profiles.remove(target),
      reauthenticate: (address, secret) => facade.reauthenticate(address, secret),
      deleteUser: () => facade.deleteCurrentUser(),
    });
    expect(await facade.currentUser()).toBeNull();
    await expect(facade.signIn(email, password)).rejects.toThrow('이메일 또는 비밀번호가 올바르지 않습니다.');
  });
});
