import type { FirebaseApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseApp } from './app';
import { EMULATOR, type FirebaseSettings } from './config';

const connected = new WeakMap<FirebaseApp, Firestore>();

export function firestoreOf(settings: FirebaseSettings): Firestore {
  const app = firebaseApp(settings);
  const existing = connected.get(app);
  if (existing) return existing;
  const database = getFirestore(app);
  if (settings.useEmulator) {
    connectFirestoreEmulator(database, EMULATOR.firestoreHost, EMULATOR.firestorePort);
  }
  connected.set(app, database);
  return database;
}
