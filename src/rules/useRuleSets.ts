import { createContext, useContext } from 'react';
import type { RuleSetRepository } from './ruleSetRepository';

export const RuleSetRepositoryContext = createContext<RuleSetRepository | null>(null);

export function useRuleSetRepository(): RuleSetRepository {
  const repository = useContext(RuleSetRepositoryContext);
  if (!repository) throw new Error('RuleSetRepositoryContext가 없습니다.');
  return repository;
}
