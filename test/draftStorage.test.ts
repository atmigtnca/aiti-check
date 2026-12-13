import { describe, expect, it } from 'vitest';
import { clearDraft, DRAFT_STORAGE_KEY, type DraftStorage, readDraft, writeDraft } from '../src/state/draftStorage';

class MemoryStorage implements DraftStorage {
  private readonly values = new Map<string, string>();
  failWrites = false;
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('저장 공간을 쓸 수 없습니다.');
    this.values.set(key, value);
  }
  removeItem(key: string): void {
    this.values.delete(key);
  }
  raw(): string | null {
    return this.getItem(DRAFT_STORAGE_KEY);
  }
}

const SNAPSHOT = { text: '결론적으로 좋다.', genre: '보고서' as const, revised: '좋다.' };

describe('초안 저장', () => {
  it('글·장르·고친 글을 저장하고 그대로 되읽는다', () => {
    const storage = new MemoryStorage();
    writeDraft(storage, SNAPSHOT);
    expect(readDraft(storage)).toEqual(SNAPSHOT);
  });

  it('글도 고친 글도 비면 저장하지 않고 남아 있던 초안을 지운다', () => {
    const storage = new MemoryStorage();
    writeDraft(storage, SNAPSHOT);
    writeDraft(storage, { text: '   ', genre: '일반', revised: '' });
    expect(storage.raw()).toBeNull();
    expect(readDraft(storage)).toBeNull();
  });

  it('깨진 JSON, 모르는 장르, 잘못된 필드는 없는 초안으로 본다', () => {
    const storage = new MemoryStorage();
    storage.setItem(DRAFT_STORAGE_KEY, '{');
    expect(readDraft(storage)).toBeNull();
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ text: '글', genre: '없는장르', revised: '' }));
    expect(readDraft(storage)).toBeNull();
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ text: 3, genre: '일반', revised: '' }));
    expect(readDraft(storage)).toBeNull();
  });

  it('저장 공간이 거절해도 던지지 않고 초안 없음으로 본다', () => {
    const storage = new MemoryStorage();
    storage.failWrites = true;
    expect(() => writeDraft(storage, SNAPSHOT)).not.toThrow();
    expect(readDraft(storage)).toBeNull();
    expect(() => clearDraft(storage)).not.toThrow();
  });

  it('대상 AI와 강도도 초안에 담아 되읽는다', () => {
    const storage = new MemoryStorage();
    writeDraft(storage, { ...SNAPSHOT, target: 'Claude', intensity: '가볍게' });
    expect(readDraft(storage)).toEqual({ ...SNAPSHOT, target: 'Claude', intensity: '가볍게' });
  });

  it('모르는 대상 AI와 강도는 기본값으로 되돌린다', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ text: '글', genre: '일반', revised: '', target: '없는AI', intensity: 3 }),
    );
    expect(readDraft(storage)).toEqual({ text: '글', genre: '일반', revised: '' });
  });

  it('무시한 지적 키도 초안에 담아 되읽는다', () => {
    const storage = new MemoryStorage();
    writeDraft(storage, { ...SNAPSHOT, ignored: ['D-1:0:6', 'A-3:8:12'] });
    expect(readDraft(storage)).toEqual({ ...SNAPSHOT, ignored: ['D-1:0:6', 'A-3:8:12'] });
  });

  it('무시 목록에서 문자열이 아닌 값과 빈 키를 걸러 내고 500개까지만 담는다', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ text: '글', genre: '일반', revised: '', ignored: [3, '', 'A-1:0:1', null] }),
    );
    expect(readDraft(storage)?.ignored).toEqual(['A-1:0:1']);
    writeDraft(storage, {
      text: '글',
      genre: '일반',
      revised: '',
      ignored: Array.from({ length: 600 }, (_, i) => `A-1:${i}:${i + 1}`),
    });
    expect(readDraft(storage)?.ignored).toHaveLength(500);
  });

  it('20만 자를 넘는 글은 앞부분만 남겨 브라우저 저장 공간을 지킨다', () => {
    const storage = new MemoryStorage();
    writeDraft(storage, { text: '가'.repeat(200_005), genre: '일반', revised: '' });
    expect(readDraft(storage)?.text).toHaveLength(200_000);
  });

  it('경계에 놓인 이모지를 반으로 자르지 않고 코드포인트 20만 자까지만 남긴다', () => {
    const storage = new MemoryStorage();
    const text = `${'가'.repeat(199_999)}😀${'나'.repeat(10)}`;
    writeDraft(storage, { text, genre: '일반', revised: '' });
    const saved = readDraft(storage)?.text ?? '';
    expect([...saved]).toHaveLength(200_000);
    expect([...saved].at(-1)).toBe('😀');
    expect(saved.endsWith('😀')).toBe(true);
  });

  it('저장이 성공하면 참을 거절하면 거짓을 돌려준다', () => {
    const storage = new MemoryStorage();
    expect(writeDraft(storage, SNAPSHOT)).toBe(true);
    expect(writeDraft(storage, { text: '   ', genre: '일반', revised: '' })).toBe(true);
    storage.failWrites = true;
    expect(writeDraft(storage, SNAPSHOT)).toBe(false);
    expect(clearDraft(storage)).toBe(true);
    storage.removeItem = () => {
      throw new Error('저장 공간을 쓸 수 없습니다.');
    };
    expect(clearDraft(storage)).toBe(false);
  });
});
