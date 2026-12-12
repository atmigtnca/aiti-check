import type { DocumentData, Firestore } from 'firebase/firestore';
import type { FirebaseFacade } from './facade';
import { CheckStoreError } from './errors';
import {
  DEFAULT_PROFILE,
  normalizeProfile,
  type ProfileDraft,
  type ProfileFields,
  profileFromStored,
} from '../profile/profileModel';
import type { ProfileRepository } from '../profile/profileRepository';

type FirestoreSdk = typeof import('firebase/firestore');

const USERS = 'users';

function millisOf(value: unknown): number {
  const candidate = value as { toMillis?: () => number } | null;
  if (candidate && typeof candidate.toMillis === 'function') return candidate.toMillis();
  return typeof value === 'number' ? value : 0;
}

function fieldsOf(data: DocumentData): ProfileFields {
  return profileFromStored({
    ...data,
    createdAt: millisOf(data.createdAt),
    updatedAt: millisOf(data.updatedAt),
  });
}

export class FirestoreProfileRepository implements ProfileRepository {
  private readonly facade: FirebaseFacade;
  private sdkModule: Promise<FirestoreSdk> | null = null;

  constructor(facade: FirebaseFacade) {
    this.facade = facade;
  }

  async load(uid: string): Promise<ProfileFields> {
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const snapshot = await sdk.getDoc(this.docOf(sdk, db, uid));
      if (!snapshot.exists()) return { ...DEFAULT_PROFILE, createdAt: 0, updatedAt: 0 };
      return fieldsOf(snapshot.data());
    });
  }

  async save(uid: string, draft: ProfileDraft): Promise<ProfileFields> {
    const fields = normalizeProfile(draft);
    return this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      const ref = this.docOf(sdk, db, uid);
      const snapshot = await sdk.getDoc(ref);
      if (snapshot.exists()) {
        await sdk.updateDoc(ref, { ...fields, updatedAt: sdk.serverTimestamp() });
      } else {
        await sdk.setDoc(ref, { ...fields, createdAt: sdk.serverTimestamp(), updatedAt: sdk.serverTimestamp() });
      }
      const saved = await sdk.getDoc(ref);
      return fieldsOf(saved.data() ?? {});
    });
  }

  async remove(uid: string): Promise<void> {
    await this.attempt(async () => {
      const sdk = await this.sdk();
      const db = await this.database();
      await sdk.deleteDoc(sdk.doc(db, USERS, uid));
    });
  }

  private docOf(sdk: FirestoreSdk, db: Firestore, uid: string) {
    return sdk.doc(db, USERS, uid);
  }

  private async database(): Promise<Firestore> {
    return this.facade.database();
  }

  private sdk(): Promise<FirestoreSdk> {
    this.sdkModule ??= import('firebase/firestore');
    return this.sdkModule;
  }

  private async attempt<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      throw new CheckStoreError(typeof code === 'string' ? code : undefined);
    }
  }
}
