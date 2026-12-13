import { describe, expect, it } from 'vitest';
import { watchConnection } from '../src/state/connection';

class FakeSource {
  readonly listeners = new Map<string, Set<() => void>>();
  addEventListener(type: string, listener: () => void): void {
    const listeners = this.listeners.get(type) ?? new Set<() => void>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }
  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }
  count(): number {
    let total = 0;
    for (const listeners of this.listeners.values()) total += listeners.size;
    return total;
  }
}

describe('연결 감시 안전장치', () => {
  it('대상이 깨져도 등록과 해지가 던지지 않는다', () => {
    const stop = watchConnection(null as unknown as FakeSource, () => undefined);
    expect(() => stop()).not.toThrow();
  });

  it('변경 통지가 함수가 아니면 등록하지 않는다', () => {
    const source = new FakeSource();
    const stop = watchConnection(source, null as unknown as () => void);
    expect(source.count()).toBe(0);
    expect(() => stop()).not.toThrow();
  });

  it('해지 중 대상이 던져도 해지 함수는 던지지 않는다', () => {
    const source = new FakeSource();
    source.removeEventListener = () => {
      throw new Error('해지 실패');
    };
    const stop = watchConnection(source, () => undefined);
    expect(() => stop()).not.toThrow();
  });

  it('정상 대상에는 두 사건을 등록하고 해지하면 모두 푼다', () => {
    const source = new FakeSource();
    const stop = watchConnection(source, () => undefined);
    expect(source.count()).toBe(2);
    stop();
    expect(source.count()).toBe(0);
  });
});
