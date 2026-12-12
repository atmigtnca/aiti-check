import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthStore } from './auth/authStore';
import { AuthContext } from './auth/useAuth';
import { FirebaseFacade } from './firebase/facade';
import { AnalysisStore } from './state/analysisStore';
import { StoreContext } from './state/useAnalysisStore';
import { App } from './ui/App';
import './ui/app.css';

const store = new AnalysisStore();
const auth = new AuthStore(new FirebaseFacade());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthContext.Provider value={auth}>
      <StoreContext.Provider value={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StoreContext.Provider>
    </AuthContext.Provider>
  </StrictMode>,
);
