import type { DocumentData, DocumentReference, Firestore } from 'firebase/firestore';
import { CheckStoreError } from './errors';
import type { FirebaseFacade } from './facade';
import {
  fromStoredRuleSet,
  normalizeRuleSetDraft,
  normalizeRuleSetEdit,
  RuleSetValidationError,
  type RuleSetDraft,
  type RuleSetEdit,
  type RuleSetRecord,
} from '../rules/ruleSetModel';
import type { RuleSetRepository } from '../rules/ruleSetRepository';

type FirestoreSdk = typeof import('firebase/firestore');

const RULE_SETS = 'ruleSets';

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

export class FirestoreRuleSetRepository implements RuleSetRepository {
  private readonly facade: FirebaseFacade;
  private sdkModule: Promise<FirestoreSdk> | null = null;

  constructor(facade: FirebaseFacade) {
    this.facade = facade;
  }

  async list(uid: string, email: string | null): Promise<RuleSetRecord[]> {
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const own = await sdk.getDocs(sdk.query(sdk.collection(db, RULE_SETS), sdk.where('ownerId', '==', uid)));
      const shared = email === null ? [] : await this.sharedVisible(sdk, db, email);
      const seen = new Set<string>();
      return [...own.docs, ...shared].flatMap((entry) => {
        if (seen.has(entry.id)) return [];
        seen.add(entry.id);
        return [this.recordOf(entry.id, entry.data())];
      });
    });
  }

  private async sharedVisible(sdk: FirestoreSdk, db: Firestore, email: string) {
    try {
      return (
        await sdk.getDocs(
          sdk.query(
            sdk.collection(db, RULE_SETS),
            sdk.where('shared', '==', true),
            sdk.where('memberIds', 'array-contains', email.toLowerCase()),
          ),
        )
      ).docs;
    } catch (caught) {
      if (errorCode(caught) === 'permission-denied') return [];
      throw caught;
    }
  }

  async create(uid: string, draft: RuleSetDraft): Promise<RuleSetRecord> {
    const fields = normalizeRuleSetDraft(draft);
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = await sdk.addDoc(sdk.collection(db, RULE_SETS), {
        ...fields,
        ownerId: uid,
        shared: false,
        memberIds: [],
        createdAt: sdk.serverTimestamp(),
        updatedAt: sdk.serverTimestamp(),
      });
      return this.read(sdk, ref);
    });
  }

  async update(uid: string, id: string, edit: RuleSetEdit): Promise<RuleSetRecord> {
    const fields = normalizeRuleSetEdit(edit);
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = this.docOf(sdk, db, id);
      await sdk.updateDoc(ref, { ...fields, updatedAt: sdk.serverTimestamp() });
      return this.read(sdk, ref);
    });
  }

  remove(uid: string, id: string): Promise<void> {
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      await sdk.deleteDoc(this.docOf(sdk, db, id));
    });
  }

  removeOwned(uid: string): Promise<void> {
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      for (;;) {
        const snapshot = await sdk.getDocs(
          sdk.query(sdk.collection(db, RULE_SETS), sdk.where('ownerId', '==', uid), sdk.limit(200)),
        );
        if (snapshot.empty) return;
        const batch = sdk.writeBatch(db);
        snapshot.docs.forEach((entry) => batch.delete(entry.ref));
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

  private docOf(sdk: FirestoreSdk, db: Firestore, id: string): DocumentReference<DocumentData> {
    return sdk.doc(db, RULE_SETS, id);
  }

  private async read(sdk: FirestoreSdk, ref: DocumentReference<DocumentData>): Promise<RuleSetRecord> {
    const snapshot = await sdk.getDoc(ref);
    if (!snapshot.exists()) throw new CheckStoreError('not-found');
    return this.recordOf(snapshot.id, snapshot.data());
  }

  private recordOf(id: string, data: DocumentData): RuleSetRecord {
    return fromStoredRuleSet(id, withMillis(data));
  }

  private async attempt<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof RuleSetValidationError || error instanceof CheckStoreError) throw error;
      throw new CheckStoreError(errorCode(error));
    }
  }
}
