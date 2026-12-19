import { RouterProvider } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthBootstrapGate } from '@/app/AuthBootstrapGate';
import { router } from '@/app/router';

export function App() {
  return (
    <ErrorBoundary>
      <AuthBootstrapGate>
        <RouterProvider router={router} />
      </AuthBootstrapGate>
    </ErrorBoundary>
  );
}

export default App;
