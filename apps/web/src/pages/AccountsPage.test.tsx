import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { CONNECTION_ERROR_MESSAGE } from '../services/http';
import { AccountsPage } from './AccountsPage';
import { makeAccount, seedAccounts } from '../test/msw/handlers';
import { server } from '../test/msw/server';
import { renderWithProviders } from '../test/render';

function renderPage() {
  return renderWithProviders(<AccountsPage />);
}

async function findAccountList() {
  return screen.findByRole('list');
}

function menuOf(name: string) {
  return screen.getByRole('button', { name: `Opções da conta ${name}` });
}

describe('AccountsPage', () => {
  it('mostra o título, o subtítulo e o botão de adicionar conta', async () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Contas' })).toBeInTheDocument();
    expect(screen.getByText('Selecione uma conta para começar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adicionar conta' })).toBeInTheDocument();
    await findAccountList();
  });

  it('avisa que está carregando e depois lista as contas da API, na ordem recebida', async () => {
    renderPage();

    expect(screen.getByText('Carregando contas…')).toHaveAttribute('role', 'status');

    const list = await findAccountList();
    const links = within(list)
      .getAllByRole('listitem')
      .map((item) => within(item).getByRole('link').getAttribute('aria-label'));

    expect(links).toEqual(seedAccounts.map((account) => `Acessar conta ${account.name}`));
    expect(screen.queryByText('Carregando contas…')).not.toBeInTheDocument();
  });

  it('leva cada card para o endereço da conta', async () => {
    renderPage();
    await findAccountList();

    expect(screen.getByRole('link', { name: 'Acessar conta AdOps' })).toHaveAttribute(
      'href',
      '/contas/AdOps/2',
    );
  });

  it('mostra um aviso quando não há contas', async () => {
    server.use(http.get('/api/accounts', () => HttpResponse.json([])));
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Nenhuma conta cadastrada.' })).toBeVisible();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('mostra a mensagem de erro da API e permite tentar de novo', async () => {
    let calls = 0;
    server.use(
      http.get('/api/accounts', () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Erro interno. Tente novamente.' } },
            { status: 500 },
          );
        }
        return HttpResponse.json([makeAccount(9, 'Recuperada')]);
      }),
    );
    const user = userEvent.setup();
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar as contas.');
    expect(alert).toHaveTextContent('Erro interno. Tente novamente.');

    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Recuperada')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it('explica a falha quando o servidor está fora do ar', async () => {
    server.use(http.get('/api/accounts', () => HttpResponse.error()));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(CONNECTION_ERROR_MESSAGE);
  });

  describe('menu de opções do card', () => {
    it('abre só um menu por vez', async () => {
      const user = userEvent.setup();
      renderPage();
      await findAccountList();

      await user.click(menuOf('AdOps'));
      expect(menuOf('AdOps')).toHaveAttribute('aria-expanded', 'true');

      await user.click(menuOf('TechOps'));
      expect(menuOf('AdOps')).toHaveAttribute('aria-expanded', 'false');
      expect(menuOf('TechOps')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getAllByRole('button', { name: 'Editar' })).toHaveLength(1);
    });

    it('fecha ao clicar de novo no botão de opções', async () => {
      const user = userEvent.setup();
      renderPage();
      await findAccountList();

      await user.click(menuOf('AdOps'));
      await user.click(menuOf('AdOps'));

      expect(menuOf('AdOps')).toHaveAttribute('aria-expanded', 'false');
    });

    it('fecha ao clicar fora do menu', async () => {
      const user = userEvent.setup();
      renderPage();
      await findAccountList();

      await user.click(menuOf('AdOps'));
      await user.click(screen.getByRole('heading', { level: 1 }));

      expect(menuOf('AdOps')).toHaveAttribute('aria-expanded', 'false');
    });

    it('fecha com Esc e devolve o foco ao botão de opções', async () => {
      const user = userEvent.setup();
      renderPage();
      await findAccountList();

      await user.click(menuOf('AdOps'));
      await user.tab();
      expect(screen.getByRole('button', { name: 'Editar' })).toHaveFocus();

      await user.keyboard('{Escape}');

      expect(menuOf('AdOps')).toHaveAttribute('aria-expanded', 'false');
      expect(menuOf('AdOps')).toHaveFocus();
    });

    it.each(['Editar', 'Excluir'])('fecha depois de escolher "%s"', async (action) => {
      const user = userEvent.setup();
      renderPage();
      await findAccountList();

      await user.click(menuOf('AdOps'));
      await user.click(screen.getByRole('button', { name: action }));

      await waitFor(() => expect(menuOf('AdOps')).toHaveAttribute('aria-expanded', 'false'));
    });
  });
});
