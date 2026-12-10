import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import CardAccount from '../../components/CardAccount/CardAccount';

const account = { id: 7, name: 'AdOps', description: 'Descrição da conta.' };

function renderCard(props: Partial<ICardAccountProps> = {}) {
  const handlers = {
    handleEditAccount: vi.fn(),
    editModal: vi.fn(),
    handleDeleteAccount: vi.fn(),
  };
  render(
    <MemoryRouter>
      <CardAccount {...account} selectedId={null} {...handlers} {...props} />
    </MemoryRouter>,
  );
  return handlers;
}

describe('CardAccount', () => {
  it('exibe nome, descrição e link de acesso da conta', () => {
    renderCard();

    expect(screen.getByText('AdOps')).toBeInTheDocument();
    expect(screen.getByText('Descrição da conta.')).toBeInTheDocument();
    const avatar = document.querySelector('img');
    expect(avatar).toHaveAttribute('src', '/ic-card.png');
    expect(avatar).toHaveAttribute('alt', '');
    expect(screen.getByRole('link', { name: 'Acessar conta AdOps' })).toHaveAttribute(
      'href',
      '/contas/AdOps/7',
    );
  });

  it('expõe o botão de opções com nome acessível e estado recolhido', () => {
    renderCard();

    const toggle = screen.getByRole('button', { name: 'Opções da conta AdOps' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).not.toHaveAttribute('aria-controls');
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument();
  });

  it('aciona o botão de opções pelo teclado', async () => {
    const user = userEvent.setup();
    const { handleEditAccount } = renderCard();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Opções da conta AdOps' })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(handleEditAccount).toHaveBeenCalledWith(7, 'AdOps', 'Descrição da conta.');
  });

  it('mostra as ações quando a conta está selecionada', () => {
    renderCard({ selectedId: 7 });

    const toggle = screen.getByRole('button', { name: 'Opções da conta AdOps' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', 'account-actions-7');
    expect(document.getElementById('account-actions-7')).toBeInTheDocument();
  });

  it('chama editModal ao clicar em Editar sem disparar o botão de opções', async () => {
    const user = userEvent.setup();
    const { editModal, handleEditAccount } = renderCard({ selectedId: 7 });

    await user.click(screen.getByRole('button', { name: /editar/i }));

    expect(editModal).toHaveBeenCalledWith(7, 'AdOps', 'Descrição da conta.');
    expect(handleEditAccount).not.toHaveBeenCalled();
  });

  it('chama handleDeleteAccount ao clicar em Excluir', async () => {
    const user = userEvent.setup();
    const { handleDeleteAccount, handleEditAccount } = renderCard({ selectedId: 7 });

    await user.click(screen.getByRole('button', { name: /excluir/i }));

    expect(handleDeleteAccount).toHaveBeenCalledWith(7);
    expect(handleEditAccount).not.toHaveBeenCalled();
  });
});
