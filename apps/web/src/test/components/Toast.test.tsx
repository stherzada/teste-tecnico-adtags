import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toast, TOAST_DURATION_MS } from '../../components/Toast/Toast';
import { callToastify } from '../../utils/toastify';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Toast', () => {
  it('mantém a região de aviso fora do #root, mesmo sem mensagem', () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);
    render(<Toast />, { container: root });

    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    expect(root).not.toContainElement(region);
    root.remove();
  });

  it('mostra a mensagem do callToastify e some depois do tempo', () => {
    render(<Toast />);

    act(() => callToastify({ message: 'Conta “AdOps” excluída.', status: 'success' }));
    expect(screen.getByRole('status')).toHaveTextContent('Conta “AdOps” excluída.');

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByRole('status')).toHaveTextContent('Conta “AdOps” excluída.');

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('reinicia o tempo quando chega um aviso novo', () => {
    render(<Toast />);

    act(() => callToastify({ message: 'Conta “AdOps” criada.', status: 'success' }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1000));
    act(() => callToastify({ message: 'Conta “AdOps” atualizada.', status: 'success' }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));

    expect(screen.getByRole('status')).toHaveTextContent('Conta “AdOps” atualizada.');
  });

  it('marca o status para diferenciar sucesso de erro', () => {
    render(<Toast />);

    act(() => callToastify({ message: 'Selecione pelo menos uma conta!', status: 'error' }));

    expect(screen.getByText('Selecione pelo menos uma conta!').parentElement).toHaveAttribute(
      'data-status',
      'error',
    );
  });
});
