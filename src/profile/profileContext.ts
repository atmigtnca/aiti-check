import { createContext, useContext } from 'react';
import type { ProfileRepository } from './profileRepository';

export const ProfileRepositoryContext = createContext<ProfileRepository | null>(null);

export function useProfileRepository(): ProfileRepository {
  const repository = useContext(ProfileRepositoryContext);
  if (!repository) throw new Error('ProfileRepositoryContext가 없습니다.');
  return repository;
}
