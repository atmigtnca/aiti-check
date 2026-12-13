import { useAuthState } from '../auth/useAuth';
import type { LoadState } from '../history/loadable';
import { useLoadable } from '../history/useLoadable';
import type { ProfileDraft, ProfileFields } from './profileModel';
import { useProfileRepository } from './profileContext';
import { describeProfileError } from './profileRepository';

export interface ProfileView {
  state: LoadState<ProfileFields>;
  retry: () => void;
  save: (draft: ProfileDraft) => Promise<ProfileFields>;
}

export function useProfile(): ProfileView {
  const { user } = useAuthState();
  const repository = useProfileRepository();
  const { state, retry, change } = useLoadable<ProfileFields>(
    user ? () => repository.load(user.uid) : null,
    [repository, user],
    describeProfileError,
  );
  const save = async (draft: ProfileDraft): Promise<ProfileFields> => {
    if (!user) throw new Error('로그인이 필요합니다.');
    const saved = await repository.save(user.uid, draft);
    change(() => saved);
    return saved;
  };
  return { state, retry, save };
}
