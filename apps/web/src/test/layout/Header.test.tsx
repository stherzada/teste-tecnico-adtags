import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import Header from '../../components/Header/Header';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
    </MemoryRouter>,
  );
}

describe('Header', () => {
  it('agrupa os links principais numa navegação nomeada', () => {
    renderAt('/contas');

    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Home', 'Contas', 'Templates']);
  });

  it('marca apenas a aba da página atual', () => {
    renderAt('/contas');

    expect(screen.getByRole('link', { name: 'Contas' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Templates' })).not.toHaveAttribute('aria-current');
  });

  it('descreve o destino do logo e mostra o Sair com ícone decorativo', () => {
    renderAt('/contas');

    expect(screen.getByRole('link', { name: 'UOL AdTags, página inicial' })).toHaveAttribute(
      'href',
      '/',
    );
    const signOut = screen.getByRole('link', { name: 'Sair' });
    expect(signOut.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
