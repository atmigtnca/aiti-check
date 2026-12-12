export interface FirebaseSettings {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly storageBucket: string;
  readonly messagingSenderId: string;
  readonly appId: string;
  readonly useEmulator: boolean;
}

interface FirebaseEnv {
  readonly [key: string]: unknown;
}

export const EMULATOR = {
  authHost: '127.0.0.1',
  authPort: 19099,
  firestoreHost: '127.0.0.1',
  firestorePort: 18080,
} as const;

const EMULATOR_DEMO_PROJECT_ID = 'demo-aiti';

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function settingsFromEnvironment(env: FirebaseEnv = import.meta.env): FirebaseSettings {
  const useEmulator = text(env.VITE_USE_EMULATOR) === '1';
  const envOrEmulatorDefault = (value: unknown, emulatorDefault: string): string => text(value) || (useEmulator ? emulatorDefault : '');
  return {
    apiKey: envOrEmulatorDefault(env.VITE_FIREBASE_API_KEY, 'demo-api-key'),
    authDomain: envOrEmulatorDefault(env.VITE_FIREBASE_AUTH_DOMAIN, `${EMULATOR_DEMO_PROJECT_ID}.firebaseapp.com`),
    projectId: envOrEmulatorDefault(env.VITE_FIREBASE_PROJECT_ID, EMULATOR_DEMO_PROJECT_ID),
    storageBucket: envOrEmulatorDefault(env.VITE_FIREBASE_STORAGE_BUCKET, `${EMULATOR_DEMO_PROJECT_ID}.appspot.com`),
    messagingSenderId: envOrEmulatorDefault(env.VITE_FIREBASE_MESSAGING_SENDER_ID, '000000000000'),
    appId: envOrEmulatorDefault(env.VITE_FIREBASE_APP_ID, '1:000000000000:web:demo'),
    useEmulator,
  };
}
