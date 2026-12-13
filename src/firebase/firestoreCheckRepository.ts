import type { CollectionReference, DocumentData, DocumentReference, DocumentSnapshot, Firestore } from 'firebase/firestore';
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
import {
  type ComparisonRound,
  fromStoredRound,
  normalizeRoundDraft,
  type RoundDraft,
  RoundValidationError,
} from '../history/rounds';
import { CheckStoreError, type StoreAction } from './errors';
import type { FirebaseFacade } from './facade';

type FirestoreSdk = typeof import('firebase/firestore');

const USERS = 'users';
const CHECKS = 'checks';
const ROUNDS = 'rounds';

function millisOf(value: unknown): number {
  const candidate = value as { toMillis?: () => number } | null;
  if (candidate && typeof candidate.toMillis === 'function') return candidate.toMillis();
  return typeof value === 'number' ? value : 0;
}

function withMillis(data: DocumentData): DocumentData {
  return { ...data, createdAt: millisOf(data.createdAt), updatedAt: millisOf(data.updatedAt) };
}

function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

export class FirestoreCheckRepository implements CheckRepository {
  private readonly facade: FirebaseFacade;
  private sdkModule: Promise<FirestoreSdk> | null = null;

  constructor(facade: FirebaseFacade) {
    this.facade = facade;
  }

  async create(uid: string, draft: CheckDraft): Promise<CheckRecord> {
    const fields = normalizeDraft(draft);
    return this.attempt('save', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = await sdk.addDoc(this.collectionOf(sdk, db, uid), {
        ...fields,
        createdAt: sdk.serverTimestamp(),
        updatedAt: sdk.serverTimestamp(),
      });
      return this.read(sdk, ref);
    });
  }

  list(uid: string): Promise<CheckSummary[]> {
    return this.attempt('load', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const snapshot = await sdk.getDocs(sdk.query(this.collectionOf(sdk, db, uid), sdk.orderBy('createdAt', 'desc')));
      return snapshot.docs.map((entry) => {
        const data = entry.data();
        return summarize(entry.id, millisOf(data.createdAt), data);
      });
    });
  }

  get(uid: string, id: string): Promise<CheckRecord | null> {
    return this.attempt('load', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const snapshot = await sdk.getDoc(this.docOf(sdk, db, uid, id));
      return snapshot.exists() ? this.recordOf(snapshot) : null;
    });
  }

  async update(uid: string, id: string, edit: CheckEdit): Promise<CheckRecord> {
    const fields = normalizeEdit(edit);
    return this.attempt('save', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = this.docOf(sdk, db, uid, id);
      await sdk.updateDoc(ref, { title: fields.title, memo: fields.memo, updatedAt: sdk.serverTimestamp() });
      return this.read(sdk, ref);
    });
  }

  async archive(uid: string, id: string): Promise<CheckRecord> {
    return this.attempt('save', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = this.docOf(sdk, db, uid, id);
      await sdk.updateDoc(ref, { archived: true, updatedAt: sdk.serverTimestamp() });
      return this.read(sdk, ref);
    });
  }

  remove(uid: string, id: string): Promise<void> {
    return this.attempt('delete', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      await sdk.deleteDoc(this.docOf(sdk, db, uid, id));
    });
  }

  async saveRound(uid: string, checkId: string, draft: RoundDraft): Promise<ComparisonRound> {
    const fields = normalizeRoundDraft(draft);
    return this.attempt('save', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = await sdk.addDoc(this.roundsOf(sdk, db, uid, checkId), {
        ...fields,
        createdAt: sdk.serverTimestamp(),
      });
      const snapshot = await sdk.getDoc(ref);
      if (!snapshot.exists()) throw new CheckStoreError('not-found');
      return fromStoredRound(snapshot.id, withMillis(snapshot.data() ?? {}));
    });
  }

  listRounds(uid: string, checkId: string): Promise<ComparisonRound[]> {
    return this.attempt('load', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const snapshot = await sdk.getDocs(sdk.query(this.roundsOf(sdk, db, uid, checkId), sdk.orderBy('createdAt', 'asc')));
      return snapshot.docs.map((entry) => fromStoredRound(entry.id, withMillis(entry.data())));
    });
  }

  removeRound(uid: string, checkId: string, roundId: string): Promise<void> {
    return this.attempt('delete', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      await sdk.deleteDoc(sdk.doc(this.roundsOf(sdk, db, uid, checkId), roundId));
    });
  }

  removeAll(uid: string): Promise<void> {
    return this.attempt('delete', async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      for (;;) {
        const snapshot = await sdk.getDocs(sdk.query(this.collectionOf(sdk, db, uid), sdk.limit(50)));
        if (snapshot.empty) return;
        let batch = sdk.writeBatch(db);
        let pending = 0;
        for (const check of snapshot.docs) {
          const rounds = await sdk.getDocs(this.roundsOf(sdk, db, uid, check.id));
          for (const round of rounds.docs) {
            batch.delete(round.ref);
            pending += 1;
            if (pending === 400) {
              await batch.commit();
              batch = sdk.writeBatch(db);
              pending = 0;
            }
          }
          batch.delete(check.ref);
          pending += 1;
        }
        await batch.commit();
      }
    });
  }

  private sdk(): Promise<FirestoreSdk> {
    this.sdkModule ??= import('firebase/firestore');
    return this.sdkModule;
  }

  private database(): Promise<Firestore> {
    return this.facade.database();
  }

  private roundsOf(sdk: FirestoreSdk, db: Firestore, uid: string, checkId: string): CollectionReference<DocumentData> {
    return sdk.collection(db, USERS, uid, CHECKS, checkId, ROUNDS);
  }

  private collectionOf(sdk: FirestoreSdk, db: Firestore, uid: string): CollectionReference<DocumentData> {
    return sdk.collection(db, USERS, uid, CHECKS);
  }

  private docOf(sdk: FirestoreSdk, db: Firestore, uid: string, id: string): DocumentReference<DocumentData> {
    return sdk.doc(db, USERS, uid, CHECKS, id);
  }

  private async read(sdk: FirestoreSdk, ref: DocumentReference<DocumentData>): Promise<CheckRecord> {
    const snapshot = await sdk.getDoc(ref);
    if (!snapshot.exists()) throw new CheckStoreError('not-found');
    return this.recordOf(snapshot);
  }

  private recordOf(snapshot: DocumentSnapshot): CheckRecord {
    return fromStored(snapshot.id, withMillis(snapshot.data() ?? {}));
  }

  private async attempt<T>(action: StoreAction, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof CheckValidationError || error instanceof RoundValidationError || error instanceof CheckStoreError) throw error;
      throw new CheckStoreError(errorCode(error), action);
    }
  }
}
