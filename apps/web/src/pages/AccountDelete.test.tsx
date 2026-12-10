import type { Account } from '@adtags/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AccountsPage } from './AccountsPage';
import { seedAccounts } from '../test/msw/handlers';
import { server } from '../test/msw/server';
import { renderWithProviders } from '../test/render';

let accounts: Account[];
let deleted: number[];

beforeEach(() => {
  accounts = [...seedAccounts];
  deleted = [];
  server.use(
    http.get('/api/accounts', () => HttpResponse.json(accounts)),
    http.delete('/api/accounts/:id', ({ params }) => {
      const id = Number(params.id);
      deleted.push(id);
      accounts = accounts.filter((account) => account.id !== id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
});

afterEach(() => {
  document.getElementById('root')?.remove();
});

async function renderPage() {
  const root = document.createElement('div');
  root.id = 'root';
  document.body.appendChild(root);
  const user = userEvent.setup();
  renderWithProviders(<AccountsPage />, { container: root });
  await screen.findByRole('list');
  return { user, root };
}

function toggleOf(name: string) {
  return screen.getByRole('button', { name: `Opções da conta ${name}` });
}

async function openDelete(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(toggleOf(name));
  await user.click(screen.getByRole('button', { name: 'Excluir' }));
  return screen.getByRole('alertdialog', { name: 'Excluir conta permanentemente' });
}

describe('exclusão de conta', () => {
  it('pede confirmação num alertdialog com o foco na opção segura', async () => {
    const { user, root } = await renderPage();

    const dialog = await openDelete(user, 'AdOps');

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription(
      'Tem certeza que deseja excluir a conta “AdOps”? Essa ação não poderá ser desfeita.',
    );
    expect(within(dialog).getByRole('button', { name: 'Voltar' })).toHaveFocus();
    expect(root).toHaveAttribute('inert');
    expect(menuIsClosed()).toBe(true);
  });

  it('exclui, remove o card, avisa e leva o foco ao card seguinte', async () => {
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'AdOps');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(deleted).toEqual([2]);
    expect(screen.queryByRole('button', { name: 'Opções da conta AdOps' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Conta “AdOps” excluída.');
    expect(document.getElementById('root')).not.toContainElement(screen.getByRole('status'));
    expect(toggleOf('TechOps')).toHaveFocus();
  });

  it('leva o foco ao card anterior quando exclui o último da lista', async () => {
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'Time Dev');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(toggleOf('TechOps')).toHaveFocus());
  });

  it('leva o foco ao botão de adicionar quando exclui a única conta', async () => {
    accounts = [seedAccounts[0]];
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'Time UX');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('Nenhuma conta cadastrada.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adicionar conta' })).toHaveFocus();
  });

  it('bloqueia a confirmação repetida enquanto exclui', async () => {
    let release: () => void = () => {};
    server.use(
      http.delete('/api/accounts/:id', async ({ params }) => {
        deleted.push(Number(params.id));
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'AdOps');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
    const pending = await within(dialog).findByRole('button', { name: 'Excluindo…' });
    expect(pending).toBeDisabled();
    await user.click(pending);
    expect(deleted).toHaveLength(1);

    await act(async () => release());
  });

  it('não deixa fechar o modal enquanto exclui', async () => {
    let release: () => void = () => {};
    server.use(
      http.delete('/api/accounts/:id', async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Erro interno. Tente novamente.' } },
          { status: 500 },
        );
      }),
    );
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'AdOps');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
    await within(dialog).findByRole('button', { name: 'Excluindo…' });

    expect(dialog).toHaveAttribute('aria-busy', 'true');
    expect(dialog).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Voltar' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    await act(async () => release());

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Erro interno. Tente novamente.',
    );
    expect(within(dialog).getByRole('button', { name: 'Voltar' })).toBeEnabled();
  });

  it('mantém o modal e o card quando a exclusão falha', async () => {
    server.use(
      http.delete('/api/accounts/:id', () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Erro interno. Tente novamente.' } },
          { status: 500 },
        ),
      ),
    );
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'AdOps');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Erro interno. Tente novamente.',
    );
    expect(within(dialog).getByRole('button', { name: 'Confirmar' })).toBeEnabled();
    expect(toggleOf('AdOps')).toBeInTheDocument();
  });

  it('trata a conta que já não existia como excluída e atualiza a lista', async () => {
    server.use(
      http.delete('/api/accounts/:id', ({ params }) => {
        accounts = accounts.filter((account) => account.id !== Number(params.id));
        return HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Conta não encontrada.' } },
          { status: 404 },
        );
      }),
    );
    const { user } = await renderPage();
    const dialog = await openDelete(user, 'AdOps');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(screen.getByText('A conta “AdOps” já tinha sido excluída.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Opções da conta AdOps' })).not.toBeInTheDocument();
  });

  it.each([
    ['Esc', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    [
      'o botão Fechar',
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole('button', { name: 'Fechar' })),
    ],
    [
      'o botão Voltar',
      (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole('button', { name: 'Voltar' })),
    ],
  ])('cancela com %s e devolve o foco ao menu do card', async (_, cancel) => {
    const { user } = await renderPage();
    await openDelete(user, 'AdOps');

    await cancel(user);

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleted).toHaveLength(0);
    expect(toggleOf('AdOps')).toHaveFocus();
  });
});

function menuIsClosed() {
  return screen.queryByRole('button', { name: 'Editar' }) === null;
}
