import { useMemo } from 'react';
import { useAuthState } from '../auth/useAuth';
import { customRules } from '../engine/rules/customRule';
import type { Rule } from '../engine/types';
import { useLoadable } from '../history/useLoadable';
import type { RuleSetRecord } from './ruleSetModel';
import { describeRuleSetError } from './ruleSetRepository';
import { useRuleSetRepository } from './useRuleSets';

const NO_SAVED_RULES: RuleSetRecord[] = [];

export function useUserRules(): readonly Rule[] {
  const { user } = useAuthState();
  const repository = useRuleSetRepository();
  const { state } = useLoadable(
    user ? () => repository.list(user.uid, user.email) : null,
    [repository, user],
    describeRuleSetError,
  );
  const sources = state.status === 'ready' ? state.value : NO_SAVED_RULES;
  return useMemo(() => customRules(sources), [sources]);
}
