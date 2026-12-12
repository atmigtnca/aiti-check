import { clearDraft } from '../state/draftStorage';

export function clearDraftAndRestart(): void {
  clearDraft(window.localStorage);
  window.location.assign('/');
}
