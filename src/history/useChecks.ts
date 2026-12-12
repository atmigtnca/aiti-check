import { createContext, useContext } from 'react';
import type { CheckRepository } from './checkRepository';

export const CheckRepositoryContext = createContext<CheckRepository | null>(null);

export function useCheckRepository(): CheckRepository {
  const repository = useContext(CheckRepositoryContext);
  if (!repository) throw new Error('CheckRepositoryContext가 없습니다.');
  return repository;
}
