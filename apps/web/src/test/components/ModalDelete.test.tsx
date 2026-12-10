import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ModalDelete from '../../components/ModalDelete/ModalDelete';

function renderModal() {
  const handlers = { closeConfirmModal: vi.fn(), handleDelete: vi.fn() };
  const view = render(<ModalDelete {...handlers} selectedName="AdOps" />);
  return { ...handlers, ...view };
}

describe('ModalDelete', () => {
  it('pergunta pela conta selecionada', () => {
    renderModal();

    expect(screen.getByText('Tem certeza que deseja excluir a conta "AdOps"?')).toBeInTheDocument();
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
