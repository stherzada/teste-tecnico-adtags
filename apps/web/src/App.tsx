import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { Toast } from './components/Toast/Toast';
import { AppLayout } from './layout/AppLayout';
import { createQueryClient } from './lib/query-client';
import { AccountsPage } from './pages/AccountsPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/contas" element={<AccountsPage />} />
        <Route path="*" element={<Navigate to="/contas" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toast />
    </QueryClientProvider>
  );
}

export default App;
