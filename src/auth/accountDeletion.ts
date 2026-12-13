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

export async function purgeAndDeleteAccount(plan: AccountDeletion): Promise<void> {
  await plan.reauthenticate(plan.email, plan.password);
  await plan.purgeChecks(plan.uid);
  await plan.purgeRuleSets(plan.uid);
  await plan.purgeProfile(plan.uid);
  await plan.deleteUser();
}
