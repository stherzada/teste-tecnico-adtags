import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { Toast } from '../components/Toast/Toast';

interface RenderOptions {
  route?: string;
  container?: HTMLElement;
}

export function renderWithProviders(
  ui: ReactElement,
  { route = '/contas', container }: RenderOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      <Toast />
    </QueryClientProvider>,
    { container },
  );
}
