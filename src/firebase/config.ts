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

const DEMO_PROJECT_ID = 'demo-aiti';

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * 설정은 빌드 환경 변수에서만 읽는다. 에뮬레이터를 켜면 실제 프로젝트 값이 없어도
 * 데모 프로젝트 값으로 채워 로컬·검사 환경이 그대로 돌아간다.
 */
export function loadFirebaseSettings(env: FirebaseEnv = import.meta.env): FirebaseSettings {
  const useEmulator = text(env.VITE_USE_EMULATOR) === '1';
  const fallback = (value: unknown, demo: string): string => text(value) || (useEmulator ? demo : '');
  return {
    apiKey: fallback(env.VITE_FIREBASE_API_KEY, 'demo-api-key'),
    authDomain: fallback(env.VITE_FIREBASE_AUTH_DOMAIN, `${DEMO_PROJECT_ID}.firebaseapp.com`),
    projectId: fallback(env.VITE_FIREBASE_PROJECT_ID, DEMO_PROJECT_ID),
    storageBucket: fallback(env.VITE_FIREBASE_STORAGE_BUCKET, `${DEMO_PROJECT_ID}.appspot.com`),
    messagingSenderId: fallback(env.VITE_FIREBASE_MESSAGING_SENDER_ID, '000000000000'),
    appId: fallback(env.VITE_FIREBASE_APP_ID, '1:000000000000:web:demo'),
    useEmulator,
  };
}
