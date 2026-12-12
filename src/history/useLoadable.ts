import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { type LoadState, LoadableResource } from './loadable';

export interface LoadableView<T> {
  state: LoadState<T>;
  retry: () => void;
  change: (mutate: (value: T) => T) => void;
}

export function useLoadable<T>(
  load: (() => Promise<T>) | null,
  deps: readonly unknown[],
  toMessage: (error: unknown) => string,
): LoadableView<T> {
  const loadRef = useRef(load);
  loadRef.current = load;
  const [resource] = useState(
    () =>
      new LoadableResource<T>(() => {
        if (!loadRef.current) return Promise.reject(new Error('불러올 대상이 없습니다.'));
        return loadRef.current();
      }, toMessage),
  );
  useEffect(() => {
    if (load) void resource.load();
  }, [resource, load !== null, ...deps]);
  const state = useSyncExternalStore(resource.subscribe, resource.getState);
  return { state, retry: () => void resource.load(), change: (mutate) => resource.change(mutate) };
}
