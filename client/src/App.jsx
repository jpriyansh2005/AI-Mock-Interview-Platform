import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { InterviewSetupProvider } from './context/InterviewSetupContext';
import AppRouter from './routes/AppRouter';

/**
 * App — Root component.
 * Wraps the app in BrowserRouter, AuthProvider, ToastProvider, and InterviewSetupProvider.
 */
const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <InterviewSetupProvider>
            <AppRouter />
          </InterviewSetupProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
