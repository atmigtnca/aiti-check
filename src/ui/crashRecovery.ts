import { suppressDraftExitSave } from '../state/draftAutosave';
import { clearDraft } from '../state/draftStorage';

export function clearDraftAndRestart(): void {
  clearDraft(window.localStorage);
  suppressDraftExitSave();
  window.location.assign('/');
}
