export interface AccountDeletion {
  readonly uid: string;
  readonly email: string;
  readonly password: string;
  readonly purgeChecks: (uid: string) => Promise<void>;
  readonly purgeRuleSets: (uid: string) => Promise<void>;
  readonly purgeProfile: (uid: string) => Promise<void>;
  readonly reauthenticate: (email: string, password: string) => Promise<void>;
  readonly deleteUser: () => Promise<void>;
}

const INVALID_PLAN_MESSAGE = '계정을 지우지 못했습니다. 잠시 후 다시 시도해 주세요.';

export async function purgeAndDeleteAccount(plan: AccountDeletion): Promise<void> {
  if (!hasUsablePlan(plan)) throw new Error(INVALID_PLAN_MESSAGE);
  await plan.reauthenticate(plan.email, plan.password);
  await plan.purgeChecks(plan.uid);
  await plan.purgeRuleSets(plan.uid);
  await plan.purgeProfile(plan.uid);
  await plan.deleteUser();
}

function hasUsablePlan(plan: AccountDeletion): boolean {
  return (
    typeof plan?.uid === 'string' &&
    plan.uid.trim().length > 0 &&
    typeof plan?.email === 'string' &&
    typeof plan?.password === 'string' &&
    typeof plan?.reauthenticate === 'function' &&
    typeof plan?.purgeChecks === 'function' &&
    typeof plan?.purgeRuleSets === 'function' &&
    typeof plan?.purgeProfile === 'function' &&
    typeof plan?.deleteUser === 'function'
  );
}
