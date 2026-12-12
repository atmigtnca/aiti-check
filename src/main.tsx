import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AnalysisStore } from './state/analysisStore';
import { StoreContext } from './state/useAnalysisStore';
import { App } from './ui/App';
import './ui/app.css';

const store = new AnalysisStore();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreContext.Provider value={store}>
      <App />
    </StoreContext.Provider>
  </StrictMode>,
);
