import { describe, expect, it } from 'vitest';
import { settingsFromEnvironment } from '../src/firebase/config';

describe('환경 설정 안전장치', () => {
  it('환경 자체가 없거나 객체가 아니면 빈 설정으로 읽는다', () => {
    expect(settingsFromEnvironment(null as unknown as Record<string, unknown>).apiKey).toBe('');
    expect(settingsFromEnvironment(42 as unknown as Record<string, unknown>).apiKey).toBe('');
  });

  it('공백만 있는 설정값은 없는 값으로 본다', () => {
    const settings = settingsFromEnvironment({ VITE_FIREBASE_API_KEY: '   ' });
    expect(settings.apiKey).toBe('');
    const emulator = settingsFromEnvironment({ VITE_FIREBASE_API_KEY: '\t', VITE_USE_EMULATOR: '1' });
    expect(emulator.apiKey).toBe('demo-api-key');
  });

  it('앞뒤 공백이 붙은 설정값은 다듬어 읽는다', () => {
    const settings = settingsFromEnvironment({ VITE_FIREBASE_API_KEY: '  key-1  ' });
    expect(settings.apiKey).toBe('key-1');
  });

  it('정상 환경은 종전과 같이 읽는다', () => {
    const settings = settingsFromEnvironment({
      VITE_FIREBASE_API_KEY: 'key-1',
      VITE_FIREBASE_PROJECT_ID: 'project-1',
      VITE_USE_EMULATOR: '1',
    });
    expect(settings.apiKey).toBe('key-1');
    expect(settings.projectId).toBe('project-1');
    expect(settings.useEmulator).toBe(true);
  });
});
