import { describe, expect, it } from 'vitest';
import { type ConnectionSource, watchConnection } from '../src/state/connection';

class FakeConnectionSource implements ConnectionSource {
  online = true;
  private readonly listeners = new Map<'online' | 'offline', Set<() => void>>();

  addEventListener(type: 'online' | 'offline', listener: () => void): void {
    const group = this.listeners.get(type) ?? new Set<() => void>();
    group.add(listener);
    this.listeners.set(type, group);
  }

  removeEventListener(type: 'online' | 'offline', listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  switchTo(online: boolean): void {
    this.online = online;
    for (const listener of [...(this.listeners.get(online ? 'online' : 'offline') ?? [])]) listener();
  }
}

describe('연결 상태 구독', () => {
  it('연결이 끊기면 알린다', () => {
    const source = new FakeConnectionSource();
    const changes: boolean[] = [];
    watchConnection(source, () => changes.push(source.online));
    source.switchTo(false);
    expect(changes).toEqual([false]);
  });

  it('연결이 돌아오면 다시 알린다', () => {
    const source = new FakeConnectionSource();
    const changes: boolean[] = [];
    watchConnection(source, () => changes.push(source.online));
    source.switchTo(false);
    source.switchTo(true);
    expect(changes).toEqual([false, true]);
  });

  it('구독을 그만두면 더 알리지 않는다', () => {
    const source = new FakeConnectionSource();
    const changes: boolean[] = [];
    const stop = watchConnection(source, () => changes.push(source.online));
    stop();
    source.switchTo(false);
    expect(changes).toEqual([]);
  });
});
