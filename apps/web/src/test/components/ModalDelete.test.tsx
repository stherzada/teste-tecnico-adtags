import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ModalDelete from '../../components/ModalDelete/ModalDelete';

function renderModal() {
  const handlers = { closeConfirmModal: vi.fn(), handleDelete: vi.fn() };
  const view = render(<ModalDelete {...handlers} selectedName="AdOps" />);
  return { ...handlers, ...view };
}

describe('ModalDelete', () => {
  it('pergunta pela conta selecionada, com o nome em destaque', () => {
    renderModal();

    const dialog = screen.getByRole('alertdialog', { name: 'Excluir item Permanentemente' });
    expect(dialog).toHaveAccessibleDescription(
      'Tem certeza que deseja excluir a conta “AdOps”? Essa ação não poderá ser desfeita.',
    );
    expect(screen.getByText('“AdOps”').tagName).toBe('SPAN');
  });

  it('trata o ícone do cabeçalho como decorativo', () => {
    const { container } = renderModal();

    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('mostra o erro e reabilita a confirmação quando a exclusão falha', async () => {
    const user = userEvent.setup();
    const handleDelete = vi.fn().mockRejectedValue(new Error('Erro interno.'));
    render(
      <ModalDelete closeConfirmModal={vi.fn()} handleDelete={handleDelete} selectedName="AdOps" />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled());
  });

  it('fecha pelo botão X acessível', async () => {
    const user = userEvent.setup();
    const { closeConfirmModal } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(closeConfirmModal).toHaveBeenCalledOnce();
  });

  it('confirma a exclusão', async () => {
    const user = userEvent.setup();
    const { handleDelete } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(handleDelete).toHaveBeenCalledOnce();
  });

  it('esconde o fundo clicável das tecnologias assistivas', () => {
    const { container } = renderModal();

    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();
    expect(overlay).toBeEmptyDOMElement();
  });
});
