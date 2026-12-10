import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AppRoutes } from './App';
import { renderWithProviders } from '../test/render';

function renderAt(path: string) {
  return renderWithProviders(<AppRoutes />, { route: path });
}

describe('rotas', () => {
  it('mostra a Home em "/" com a aba Home ativa', () => {
    renderAt('/');

    expect(screen.getByRole('heading', { level: 1, name: 'Banner GPT' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Contas' })).not.toHaveAttribute('aria-current');
  });

  it.each(['/templates', '/contas/1', '/qualquer-coisa'])(
    'leva "%s" para a tela de Contas',
    (path) => {
      renderAt(path);

      expect(screen.getByRole('heading', { level: 1, name: 'Contas' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Contas' })).toHaveAttribute('aria-current', 'page');
    },
  );

  it('monta o layout com header, conteúdo principal e footer', () => {
    renderAt('/contas');

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo');
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('oferece um atalho para pular direto ao conteúdo', () => {
    renderAt('/contas');

    const skipLink = screen.getByRole('link', { name: 'Pular para o conteúdo' });
    expect(skipLink).toHaveAttribute('href', '#conteudo');
    expect(document.body.querySelector('a')).toBe(skipLink);
  });
});
