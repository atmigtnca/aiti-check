import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import type { FirebaseSettings } from './config';

function textField(settings: FirebaseSettings | null, field: 'apiKey' | 'authDomain' | 'projectId' | 'storageBucket' | 'messagingSenderId' | 'appId'): string {
  try {
    const value: unknown = settings?.[field];
    return typeof value === 'string' ? value : '';
  } catch {
    return '';
  }
}

export function firebaseApp(settings: FirebaseSettings): FirebaseApp {
  const existing = getApps()[0];
  if (existing) return existing;
  const source = settings !== null && typeof settings === 'object' ? settings : null;
  return initializeApp({
    apiKey: textField(source, 'apiKey'),
    authDomain: textField(source, 'authDomain'),
    projectId: textField(source, 'projectId'),
    storageBucket: textField(source, 'storageBucket'),
    messagingSenderId: textField(source, 'messagingSenderId'),
    appId: textField(source, 'appId'),
  });
}
