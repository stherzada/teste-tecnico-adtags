import type { Account } from '@adtags/shared';
import { accountMessages } from '@adtags/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AccountsPage } from './AccountsPage';
import { makeAccount, seedAccounts } from '../test/msw/handlers';
import { server } from '../test/msw/server';
import { renderWithProviders } from '../test/render';

let accounts: Account[];
let requests: { method: string; url: string; body: unknown }[];

function useStatefulApi() {
  server.use(
    http.get('/api/accounts', () => HttpResponse.json(accounts)),
    http.post('/api/accounts', async ({ request }) => {
      const body = (await request.json()) as { name: string; description: string };
      requests.push({ method: 'POST', url: request.url, body });
      const created = makeAccount(accounts.length + 1, body.name, body.description);
      accounts = [...accounts, created];
      return HttpResponse.json(created, { status: 201 });
    }),
    http.put('/api/accounts/:id', async ({ request, params }) => {
      const body = (await request.json()) as { name: string; description: string };
      requests.push({ method: 'PUT', url: request.url, body });
      const id = Number(params.id);
      accounts = accounts.map((account) => (account.id === id ? { ...account, ...body } : account));
      return HttpResponse.json(accounts.find((account) => account.id === id));
    }),
  );
}

beforeEach(() => {
  accounts = [...seedAccounts];
  requests = [];
  useStatefulApi();
});

afterEach(() => {
  document.getElementById('root')?.remove();
});

async function renderPage({ strict = false } = {}) {
  const root = document.createElement('div');
  root.id = 'root';
  document.body.appendChild(root);
  const user = userEvent.setup();
  const page = <AccountsPage />;
  renderWithProviders(strict ? <StrictMode>{page}</StrictMode> : page, { container: root });
  await screen.findByRole('list');
  return { user, root };
}

async function openCreate(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Adicionar conta' }));
  return screen.getByRole('dialog', { name: 'Adicionar nova conta' });
}

async function openEdit(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: `Opções da conta ${name}` }));
  await user.click(screen.getByRole('button', { name: 'Editar' }));
  return screen.getByRole('dialog', { name: 'Editar conta' });
}

describe('modal de conta', () => {
  it('abre como diálogo modal, com foco no nome e o resto da página inerte', async () => {
    const { user, root } = await renderPage();

    const dialog = await openCreate(user);

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('textbox', { name: 'Nome da conta' })).toHaveFocus();
    expect(root).toHaveAttribute('inert');
    expect(root).not.toContainElement(dialog);
  });

  it('não marca o nome como inválido ao abrir no StrictMode do desenvolvimento', async () => {
    const { user } = await renderPage({ strict: true });
    const dialog = await openCreate(user);
    const name = within(dialog).getByRole('textbox', { name: 'Nome da conta' });

    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('aria-invalid', 'false');
  });

  it('mostra os textos do layout e marca os campos como obrigatórios', async () => {
    const { user } = await renderPage();
    const dialog = await openCreate(user);

    const name = within(dialog).getByRole('textbox', { name: 'Nome da conta' });
    const description = within(dialog).getByRole('textbox', { name: 'Descrição da conta' });

    expect(name).toHaveAttribute('placeholder', 'Ex.: AdOps');
    expect(name).toHaveAttribute('aria-required', 'true');
    expect(name).toHaveAccessibleDescription(
      'Escolha um nome único, simples e fácil de ser lembrado.',
    );
    expect(description).toHaveAttribute(
      'placeholder',
      'Ex.: Conta que gerencia tais classes de repositórios.',
    );
    expect(description).toHaveAttribute('maxLength', '40');
    expect(description).toHaveAccessibleDescription(
      'A descrição deve ser curta. Máximo de 40 caracteres.',
    );
    expect(within(dialog).getAllByText('*')).toHaveLength(2);
    expect(within(dialog).getByRole('button', { name: 'Criar conta' })).toBeInTheDocument();
  });

  it('valida antes de enviar e leva o foco ao primeiro campo inválido', async () => {
    const { user } = await renderPage();
    const dialog = await openCreate(user);

    await user.type(within(dialog).getByRole('textbox', { name: 'Descrição da conta' }), '   ');
    await user.click(within(dialog).getByRole('button', { name: 'Criar conta' }));

    const name = within(dialog).getByRole('textbox', { name: 'Nome da conta' });
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription(accountMessages.nameRequired);
    expect(
      within(dialog).getByRole('textbox', { name: 'Descrição da conta' }),
    ).toHaveAccessibleDescription(accountMessages.descriptionRequired);
    expect(name).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  it('só mostra erros depois de enviar e então os limpa enquanto a pessoa corrige', async () => {
    const { user } = await renderPage();
    const dialog = await openCreate(user);
    const name = within(dialog).getByRole('textbox', { name: 'Nome da conta' });
    const description = within(dialog).getByRole('textbox', { name: 'Descrição da conta' });

    await user.tab();
    await user.type(name, 'N'.repeat(51));
    await user.tab();
    expect(name).toHaveAttribute('aria-invalid', 'false');
    expect(description).toHaveAttribute('aria-invalid', 'false');
    expect(within(dialog).queryByText(accountMessages.nameTooLong)).toBeNull();

    await user.click(within(dialog).getByRole('button', { name: 'Criar conta' }));
    expect(name).toHaveAccessibleDescription(accountMessages.nameTooLong);
    expect(requests).toHaveLength(0);

    await user.type(name, '{Backspace}');
    expect(name).toHaveAttribute('aria-invalid', 'false');
  });

  it('cria a conta com os valores sem espaços, fecha, avisa e devolve o foco ao botão', async () => {
    const { user } = await renderPage();
    const dialog = await openCreate(user);

    await user.type(
      within(dialog).getByRole('textbox', { name: 'Nome da conta' }),
      '  Time Mobile  ',
    );
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Descrição da conta' }),
      'Apps nativos.{Enter}',
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests).toEqual([
      expect.objectContaining({
        method: 'POST',
        body: { name: 'Time Mobile', description: 'Apps nativos.' },
      }),
    ]);
    expect(screen.getByRole('link', { name: 'Acessar conta Time Mobile' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Conta “Time Mobile” criada.');
    expect(screen.getByRole('button', { name: 'Adicionar conta' })).toHaveFocus();
    expect(document.getElementById('root')).not.toHaveAttribute('inert');
  });

  it('bloqueia o envio duplicado enquanto a conta é criada', async () => {
    let release: () => void = () => {};
    server.use(
      http.post('/api/accounts', async ({ request }) => {
        requests.push({ method: 'POST', url: request.url, body: await request.json() });
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json(makeAccount(5, 'Lenta'), { status: 201 });
      }),
    );
    const { user } = await renderPage();
    const dialog = await openCreate(user);

    await user.type(within(dialog).getByRole('textbox', { name: 'Nome da conta' }), 'Lenta');
    await user.type(within(dialog).getByRole('textbox', { name: 'Descrição da conta' }), 'Demora.');
    await user.click(within(dialog).getByRole('button', { name: 'Criar conta' }));

    const pending = await within(dialog).findByRole('button', { name: 'Criando…' });
    expect(pending).toBeDisabled();
    await user.click(pending);
    expect(requests).toHaveLength(1);

    release();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('não fecha um modal aberto depois quando um envio antigo termina', async () => {
    let release: () => void = () => {};
    server.use(
      http.post('/api/accounts', async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json(makeAccount(5, 'Antiga'), { status: 201 });
      }),
    );
    const { user } = await renderPage();
    const first = await openCreate(user);
    await user.type(within(first).getByRole('textbox', { name: 'Nome da conta' }), 'Antiga');
    await user.type(within(first).getByRole('textbox', { name: 'Descrição da conta' }), 'Lenta.');
    await user.click(within(first).getByRole('button', { name: 'Criar conta' }));
    await within(first).findByRole('button', { name: 'Criando…' });

    await user.keyboard('{Escape}');
    const second = await openEdit(user, 'TechOps');

    await act(async () => {
      release();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(second).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Editar conta' })).toBe(second);
  });

  it('mantém o modal aberto e aponta o campo quando o nome já existe', async () => {
    server.use(
      http.post('/api/accounts', () =>
        HttpResponse.json(
          {
            error: {
              code: 'NAME_TAKEN',
              message: accountMessages.nameTaken,
              fields: { name: accountMessages.nameTaken },
            },
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = await renderPage();
    const dialog = await openCreate(user);

    await user.type(within(dialog).getByRole('textbox', { name: 'Nome da conta' }), 'adops');
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Descrição da conta' }),
      'Repetida.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Criar conta' }));

    const name = within(dialog).getByRole('textbox', { name: 'Nome da conta' });
    await waitFor(() => expect(name).toHaveAccessibleDescription(accountMessages.nameTaken));
    expect(name).toHaveFocus();
    expect(name).toHaveValue('adops');
    expect(within(dialog).getByRole('textbox', { name: 'Descrição da conta' })).toHaveValue(
      'Repetida.',
    );
  });

  it('mostra um alerta no modal quando a falha não é de um campo', async () => {
    server.use(http.post('/api/accounts', () => HttpResponse.error()));
    const { user } = await renderPage();
    const dialog = await openCreate(user);

    await user.type(within(dialog).getByRole('textbox', { name: 'Nome da conta' }), 'Sem rede');
    await user.type(within(dialog).getByRole('textbox', { name: 'Descrição da conta' }), 'Falha.');
    await user.click(within(dialog).getByRole('button', { name: 'Criar conta' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Não foi possível falar com o servidor.',
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('edita a conta com os dados atuais e devolve o foco ao menu do card', async () => {
    const { user } = await renderPage();
    const dialog = await openEdit(user, 'AdOps');

    const description = within(dialog).getByRole('textbox', { name: 'Descrição da conta' });
    expect(within(dialog).getByRole('textbox', { name: 'Nome da conta' })).toHaveValue('AdOps');
    expect(description).toHaveValue('Descrição da conta.');

    await user.clear(description);
    await user.type(description, 'Operações de anúncios.');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests).toEqual([
      expect.objectContaining({
        method: 'PUT',
        url: expect.stringMatching(/\/api\/accounts\/2$/),
        body: { name: 'AdOps', description: 'Operações de anúncios.' },
      }),
    ]);
    expect(screen.getByText('Operações de anúncios.')).toBeInTheDocument();
    expect(screen.getByText('Conta “AdOps” atualizada.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opções da conta AdOps' })).toHaveFocus();
  });

  it('avisa e atualiza a lista quando a conta editada não existe mais', async () => {
    server.use(
      http.put('/api/accounts/:id', () => {
        accounts = accounts.filter((account) => account.name !== 'AdOps');
        return HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Conta não encontrada.' } },
          { status: 404 },
        );
      }),
    );
    const { user } = await renderPage();
    const dialog = await openEdit(user, 'AdOps');

    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Conta não encontrada.');
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Acessar conta AdOps' })).not.toBeInTheDocument(),
    );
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
  ])('fecha sem salvar com %s e devolve o foco', async (_, close) => {
    const { user } = await renderPage();
    const dialog = await openCreate(user);
    await user.type(within(dialog).getByRole('textbox', { name: 'Nome da conta' }), 'Rascunho');

    await close(user);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requests).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Adicionar conta' })).toHaveFocus();
  });

  it('mantém o foco dentro do modal com Tab e Shift+Tab', async () => {
    const { user } = await renderPage();
    const dialog = await openCreate(user);
    const close = within(dialog).getByRole('button', { name: 'Fechar' });
    const submit = within(dialog).getByRole('button', { name: 'Criar conta' });

    submit.focus();
    await user.tab();
    expect(close).toHaveFocus();

    await user.tab({ shift: true });
    expect(submit).toHaveFocus();
  });
});
