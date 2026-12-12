import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import type { FirebaseSettings } from './config';

export function firebaseApp(settings: FirebaseSettings): FirebaseApp {
  return (
    getApps()[0] ??
    initializeApp({
      apiKey: settings.apiKey,
      authDomain: settings.authDomain,
      projectId: settings.projectId,
      storageBucket: settings.storageBucket,
      messagingSenderId: settings.messagingSenderId,
      appId: settings.appId,
    })
  );
}
