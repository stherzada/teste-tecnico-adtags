import { act, cleanup, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HomePage } from './HomePage';
import { installFakeGoogletag } from '../test/fake-googletag';
import { renderWithProviders } from '../test/render';

const SLOT_ID = 'banner-gpt-qa1-slot';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (window as { googletag?: unknown }).googletag;
  delete window.bannerGptQa1;
  delete fakeWindow().bannerRuns;
  delete fakeWindow().destroyedRuns;
});

function fakeWindow() {
  return window as unknown as { bannerRuns?: number; destroyedRuns?: number[] };
}

function statusValue(label: string) {
  return screen.getByText(label).nextElementSibling;
}

describe('Home', () => {
  it('apresenta o banner da Questão 2 e o link para a demonstração em HTML puro', () => {
    installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });

    expect(screen.getByRole('heading', { level: 1, name: 'Banner GPT' })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Abrir a demonstração em HTML puro' });
    expect(link).toHaveAttribute('href', '/banner-demo/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('busca o banner-gpt.js e executa o conteúdo na página', async () => {
    installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });

    await waitFor(() => expect(fakeWindow().bannerRuns).toBe(1));
    expect(window.bannerGptQa1).toBeDefined();
  });

  it('remove o banner que montou ao sair da página', async () => {
    installFakeGoogletag();
    const { unmount } = renderWithProviders(<HomePage />, { route: '/' });
    await waitFor(() => expect(fakeWindow().bannerRuns).toBe(1));

    unmount();

    expect(fakeWindow().destroyedRuns).toEqual([1]);
    expect(window.bannerGptQa1).toBeUndefined();
  });

  it('não executa o banner se a página for deixada antes de o arquivo chegar', async () => {
    installFakeGoogletag();
    const { unmount } = renderWithProviders(<HomePage />, { route: '/' });

    unmount();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(fakeWindow().bannerRuns).toBeUndefined();
    expect(window.bannerGptQa1).toBeUndefined();
  });

  it('no StrictMode, mantém só o banner da montagem ativa', async () => {
    installFakeGoogletag();
    const { unmount } = renderWithProviders(
      <StrictMode>
        <HomePage />
      </StrictMode>,
      { route: '/' },
    );

    await waitFor(() => expect(window.bannerGptQa1).toBeDefined());
    expect(fakeWindow().bannerRuns).toBe(1);
    expect(fakeWindow().destroyedRuns).toBeUndefined();

    unmount();
    expect(fakeWindow().destroyedRuns).toEqual([1]);
  });

  it('não remove um banner que já estava na página antes da Home', async () => {
    installFakeGoogletag();
    const destroy = vi.fn();
    window.bannerGptQa1 = { destroy };
    const { unmount } = renderWithProviders(<HomePage />, { route: '/' });
    await waitFor(() => expect(fakeWindow().bannerRuns).toBe(1));

    unmount();

    expect(destroy).not.toHaveBeenCalled();
    expect(window.bannerGptQa1).toEqual({ destroy });
  });

  it('mostra formato, refreshes e contagem para o próximo refresh do slot do banner', () => {
    const gpt = installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });
    expect(statusValue('Formato entregue')).toHaveTextContent('carregando…');
    expect(statusValue('Próximo refresh')).toHaveTextContent('–');

    act(() => {
      gpt.emit('slotRequested', SLOT_ID);
      gpt.emit('slotRenderEnded', SLOT_ID, { isEmpty: false, size: [728, 90] });
    });
    expect(statusValue('Formato entregue')).toHaveTextContent('728x90');
    expect(statusValue('Refreshes')).toHaveTextContent('0');
    expect(statusValue('Próximo refresh')).toHaveTextContent('30s');

    act(() => vi.advanceTimersByTime(10000));
    expect(statusValue('Próximo refresh')).toHaveTextContent('20s');

    act(() => {
      gpt.emit('slotRequested', SLOT_ID);
      gpt.emit('slotRenderEnded', SLOT_ID, { isEmpty: true });
    });
    expect(statusValue('Refreshes')).toHaveTextContent('1');
    expect(statusValue('Formato entregue')).toHaveTextContent('sem anúncio');
  });

  it('ignora eventos de outros slots e para de ouvir a GPT ao sair', () => {
    const gpt = installFakeGoogletag();
    const { unmount } = renderWithProviders(<HomePage />, { route: '/' });

    act(() => gpt.emit('slotRequested', 'outro-slot'));
    expect(statusValue('Próximo refresh')).toHaveTextContent('–');

    unmount();
    expect(gpt.listenerCount('slotRequested')).toBe(0);
    expect(gpt.listenerCount('slotRenderEnded')).toBe(0);
  });

  it('avisa sobre bloqueadores quando nenhum anúncio chega em 10s', () => {
    installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });

    act(() => vi.advanceTimersByTime(9999));
    expect(screen.queryByText('Nenhum anúncio chegou até agora.')).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1));
    expect(
      screen.getByText('Nenhum anúncio chegou até agora.').closest('[role="status"]'),
    ).not.toBeNull();
    expect(statusValue('Formato entregue')).toHaveTextContent('nenhum');
  });

  it('não avisa quando o anúncio chega', () => {
    const gpt = installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });

    act(() => {
      gpt.emit('slotRequested', SLOT_ID);
      gpt.emit('slotRenderEnded', SLOT_ID, { isEmpty: false, size: [728, 90] });
    });
    act(() => vi.advanceTimersByTime(20000));

    expect(screen.queryByText('Nenhum anúncio chegou até agora.')).not.toBeInTheDocument();
  });

  it('também avisa quando a GPT só responde sem anúncio', () => {
    const gpt = installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });

    act(() => {
      gpt.emit('slotRequested', SLOT_ID);
      gpt.emit('slotRenderEnded', SLOT_ID, { isEmpty: true });
    });
    act(() => vi.advanceTimersByTime(10000));

    expect(screen.getByText('Nenhum anúncio chegou até agora.')).toBeInTheDocument();
    expect(statusValue('Formato entregue')).toHaveTextContent('sem anúncio');
  });
});
