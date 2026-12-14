import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthStore } from './auth/authStore';
import { AuthContext } from './auth/useAuth';
import { FirebaseFacade } from './firebase/facade';
import { FirestoreCheckRepository } from './firebase/firestoreCheckRepository';
import { FirestoreProfileRepository } from './firebase/firestoreProfileRepository';
import { FirestoreRuleSetRepository } from './firebase/firestoreRuleSetRepository';
import { CheckRepositoryContext } from './history/useChecks';
import { ProfileRepositoryContext } from './profile/profileContext';
import { RuleSetRepositoryContext } from './rules/useRuleSets';
import { AnalysisStore } from './state/analysisStore';
import { readDraft } from './state/draftStorage';
import { StoreContext } from './state/useAnalysisStore';
import { App } from './ui/App';
import { CrashNotice } from './ui/CrashNotice';
import { ensureLazyFontFaces } from './ui/fontFaces';
import { OfflineNotice } from './ui/OfflineNotice';
import './ui/app.css';

const draft = readDraft(window.localStorage);
const store = new AnalysisStore(
  draft
    ? {
        text: draft.text,
        genre: draft.genre,
        revised: draft.revised,
        ignored: new Set(draft.ignored),
        ignoredSourceText: draft.ignored?.length ? draft.text : null,
        ...(draft.target ? { target: draft.target } : {}),
        ...(draft.intensity ? { intensity: draft.intensity } : {}),
        restoredDraft: true,
      }
    : {},
);
const facade = new FirebaseFacade();
const auth = new AuthStore(facade);
const checks = new FirestoreCheckRepository(facade);
const ruleSets = new FirestoreRuleSetRepository(facade);
const profiles = new FirestoreProfileRepository(facade);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthContext.Provider value={auth}>
      <CheckRepositoryContext.Provider value={checks}>
        <RuleSetRepositoryContext.Provider value={ruleSets}>
          <ProfileRepositoryContext.Provider value={profiles}>
            <StoreContext.Provider value={store}>
              <BrowserRouter>
                <OfflineNotice />
                <CrashNotice />
                <App />
              </BrowserRouter>
            </StoreContext.Provider>
          </ProfileRepositoryContext.Provider>
        </RuleSetRepositoryContext.Provider>
      </CheckRepositoryContext.Provider>
    </AuthContext.Provider>
  </StrictMode>,
);
ensureLazyFontFaces(document);
