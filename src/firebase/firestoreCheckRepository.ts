import { FirebaseError } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore';
import {
  type CheckDraft,
  type CheckEdit,
  type CheckRecord,
  type CheckSummary,
  CheckValidationError,
  fromStored,
  normalizeDraft,
  normalizeEdit,
  summarize,
} from '../history/checkModel';
import type { CheckRepository } from '../history/checkRepository';
import { CheckStoreError, translateStoreError } from './errors';
import type { FirebaseFacade } from './facade';

const USERS = 'users';
const CHECKS = 'checks';

/** Firestore 시각·숫자를 epoch 밀리초로 맞춘다. */
function millisOf(value: unknown): number {
  const candidate = value as { toMillis?: () => number } | null;
  if (candidate && typeof candidate.toMillis === 'function') return candidate.toMillis();
  return typeof value === 'number' ? value : 0;
}

function withMillis(data: DocumentData): DocumentData {
  return { ...data, createdAt: millisOf(data.createdAt), updatedAt: millisOf(data.updatedAt) };
}

/** `users/{uid}/checks/{id}` 저장소. Firestore 호출과 오류 번역은 이 클래스 안에서 끝난다. */
export class FirestoreCheckRepository implements CheckRepository {
  private readonly db: Firestore;

  constructor(facade: FirebaseFacade) {
    this.db = facade.database;
  }

  async create(uid: string, draft: CheckDraft): Promise<CheckRecord> {
    const fields = normalizeDraft(draft);
    return this.attempt(async () => {
      const ref = await addDoc(this.collectionOf(uid), {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return this.read(ref);
    });
  }

  list(uid: string): Promise<CheckSummary[]> {
    return this.attempt(async () => {
      const snapshot = await getDocs(query(this.collectionOf(uid), orderBy('createdAt', 'desc')));
      return snapshot.docs.map((entry) => {
        const data = entry.data();
        return summarize(entry.id, millisOf(data.createdAt), data);
      });
    });
  }

  get(uid: string, id: string): Promise<CheckRecord | null> {
    return this.attempt(async () => {
      const snapshot = await getDoc(this.docOf(uid, id));
      return snapshot.exists() ? this.recordOf(snapshot) : null;
    });
  }

  async update(uid: string, id: string, edit: CheckEdit): Promise<CheckRecord> {
    const fields = normalizeEdit(edit);
    return this.attempt(async () => {
      const ref = this.docOf(uid, id);
      await updateDoc(ref, { title: fields.title, memo: fields.memo, updatedAt: serverTimestamp() });
      return this.read(ref);
    });
  }

  remove(uid: string, id: string): Promise<void> {
    return this.attempt(() => deleteDoc(this.docOf(uid, id)));
  }

  private collectionOf(uid: string) {
    return collection(this.db, USERS, uid, CHECKS);
  }

  private docOf(uid: string, id: string): DocumentReference<DocumentData> {
    return doc(this.db, USERS, uid, CHECKS, id);
  }

  private async read(ref: DocumentReference<DocumentData>): Promise<CheckRecord> {
    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) throw new CheckStoreError('not-found');
    return this.recordOf(snapshot);
  }

  private recordOf(snapshot: DocumentSnapshot): CheckRecord {
    return fromStored(snapshot.id, withMillis(snapshot.data() ?? {}));
  }

  private async attempt<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof CheckValidationError || error instanceof CheckStoreError) throw error;
      throw new CheckStoreError(error instanceof FirebaseError ? error.code : undefined);
    }
  }
}
