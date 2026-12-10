import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HomePage } from './HomePage';
import { installFakeGoogletag } from '../test/fake-googletag';
import { renderWithProviders } from '../test/render';

const SLOT_ID = 'banner-gpt-qa1-slot';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  document.querySelectorAll('script').forEach((script) => script.remove());
  delete (window as { googletag?: unknown }).googletag;
  delete window.bannerGptQa1;
});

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

  it('carrega o banner-gpt.js na página, em ordem', () => {
    installFakeGoogletag();
    renderWithProviders(<HomePage />, { route: '/' });

    const script = document.querySelector<HTMLScriptElement>(
      'script[src="/banner-demo/banner-gpt.js"]',
    );
    expect(script).not.toBeNull();
    expect(script?.async).toBe(false);
  });

  it('remove o banner ao sair da página', () => {
    installFakeGoogletag();
    const destroy = vi.fn();
    const { unmount } = renderWithProviders(<HomePage />, { route: '/' });
    window.bannerGptQa1 = { destroy };

    unmount();

    expect(destroy).toHaveBeenCalledOnce();
    expect(document.querySelector('script[src="/banner-demo/banner-gpt.js"]')).toBeNull();
  });

  it('remove o banner quando o script termina de carregar depois da saída', () => {
    installFakeGoogletag();
    const destroy = vi.fn();
    const { unmount } = renderWithProviders(<HomePage />, { route: '/' });
    const script = document.querySelector('script[src="/banner-demo/banner-gpt.js"]');

    unmount();
    window.bannerGptQa1 = { destroy };
    script?.dispatchEvent(new Event('load'));

    expect(destroy).toHaveBeenCalledOnce();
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
});
