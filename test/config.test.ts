import { describe, expect, it } from 'vitest';
import { settingsFromEnvironment } from '../src/firebase/config';

describe('Firebase 설정 읽기', () => {
  it('에뮬레이터를 켜면 실제 프로젝트 값이 없어도 데모 프로젝트 값으로 채운다', () => {
    const settings = settingsFromEnvironment({ VITE_USE_EMULATOR: '1' });
    expect(settings).toMatchObject({
      apiKey: 'demo-api-key',
      authDomain: 'demo-aiti.firebaseapp.com',
      projectId: 'demo-aiti',
      storageBucket: 'demo-aiti.appspot.com',
      useEmulator: true,
    });
  });

  it('에뮬레이터가 아니면 환경 변수 값만 쓰고 빠진 값은 빈 문자열로 둔다', () => {
    const settings = settingsFromEnvironment({ VITE_FIREBASE_API_KEY: 'key', VITE_FIREBASE_PROJECT_ID: 'prod' });
    expect(settings).toMatchObject({ apiKey: 'key', projectId: 'prod', authDomain: '', useEmulator: false });
  });
});
