import type { Account } from '@adtags/shared';
import { useState } from 'react';
import { createPortal } from 'react-dom';

import Button from '../components/Button/button';
import CardAccount from '../components/CardAccount/CardAccount';
import AccountModal from '../components/CreateAccountModal/CreateAccountModal';
import { Icons } from '../components/Icons/Icons';
import ModalDelete from '../components/ModalDelete/ModalDelete';
import {
  useAccounts,
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from '../features/accounts/api';
import { useAccountMenu } from '../features/accounts/useAccountMenu';
import styles from './AccountsPage.module.scss';

const SKELETON_CARDS = 4;
const ADD_ACCOUNT_BUTTON_ID = 'add-account-button';

type EditableAccount = Pick<Account, 'id' | 'name' | 'description'>;
type DialogState =
  | { type: 'create' }
  | { type: 'edit'; account: EditableAccount }
  | { type: 'delete'; account: EditableAccount; neighborId: number | null }
  | null;

function accountToggle(accountId: number) {
  return document.querySelector<HTMLElement>(
    `[data-account-id="${accountId}"] button[aria-expanded]`,
  );
}

function AccountsSkeleton() {
  return (
    <>
      <p role="status" className="visually-hidden">
        Carregando contas…
      </p>
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: SKELETON_CARDS }, (_, index) => (
          <li key={index} className={styles.skeleton} />
        ))}
      </ul>
    </>
  );
}

interface AccountsListProps {
  accounts: Account[];
  onEdit: (account: EditableAccount) => void;
  onDelete: (account: EditableAccount, neighborId: number | null) => void;
}

function AccountsList({ accounts, onEdit, onDelete }: AccountsListProps) {
  const menu = useAccountMenu();

  const handleEdit = (id: number, name: string, description: string) => {
    menu.close();
    onEdit({ id, name, description });
  };

  const handleDelete = (id: number) => {
    menu.close();
    const index = accounts.findIndex((account) => account.id === id);
    if (index === -1) return;
    const { name, description } = accounts[index];
    const neighbor = accounts[index + 1] ?? accounts[index - 1];
    onDelete({ id, name, description }, neighbor?.id ?? null);
  };

  return (
    <ul className={styles.grid}>
      {accounts.map((account) => (
        <li key={account.id} data-account-id={account.id}>
          <CardAccount
            id={account.id}
            name={account.name}
            description={account.description}
            selectedId={menu.openId}
            handleEditAccount={menu.toggle}
            editModal={handleEdit}
            handleDeleteAccount={handleDelete}
          />
        </li>
      ))}
    </ul>
  );
}

export function AccountsPage() {
  const accounts = useAccounts();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [announcement, setAnnouncement] = useState('');

  const createAccount = useCreateAccount({
    onSaved: (account) => setAnnouncement(`Conta “${account.name}” criada.`),
  });
  const editAccount = useUpdateAccount({
    onSaved: (account) => setAnnouncement(`Conta “${account.name}” atualizada.`),
  });
  const deleteAccount = useDeleteAccount({
    onDeleted: (outcome, account) =>
      setAnnouncement(
        outcome === 'deleted'
          ? `Conta “${account.name}” excluída.`
          : `A conta “${account.name}” já tinha sido excluída.`,
      ),
  });

  const closeDialog = (target: DialogState) => {
    setDialog((current) => (current === target ? null : current));
  };

  const openCreate = () => {
    setAnnouncement('');
    setDialog({ type: 'create' });
  };

  const openEdit = (account: EditableAccount) => {
    setAnnouncement('');
    setDialog({ type: 'edit', account });
  };

  const openDelete = (account: EditableAccount, neighborId: number | null) => {
    setAnnouncement('');
    setDialog({ type: 'delete', account, neighborId });
  };

  const returnFocus = () => {
    if (dialog?.type === 'edit' || dialog?.type === 'delete') {
      const toggle = accountToggle(dialog.account.id);
      if (toggle) return toggle;
    }
    if (dialog?.type === 'delete' && dialog.neighborId !== null) {
      const neighbor = accountToggle(dialog.neighborId);
      if (neighbor) return neighbor;
    }
    return document.getElementById(ADD_ACCOUNT_BUTTON_ID);
  };

  const confirmDelete = async (target: Extract<DialogState, { type: 'delete' }>) => {
    await deleteAccount.mutateAsync(target.account);
    closeDialog(target);
  };

  let content;
  if (accounts.isPending) {
    content = <AccountsSkeleton />;
  } else if (accounts.isError) {
    content = (
      <div role="alert" className={styles.feedback}>
        <h2>Não foi possível carregar as contas.</h2>
        <p>{accounts.error.message}</p>
        <Button
          mode="primary"
          text={accounts.isFetching ? 'Tentando…' : 'Tentar novamente'}
          disabled={accounts.isFetching}
          onClick={() => void accounts.refetch()}
        />
      </div>
    );
  } else if (accounts.data.length === 0) {
    content = (
      <div className={styles.feedback}>
        <h2>Nenhuma conta cadastrada.</h2>
        <p>Use o botão “Adicionar conta” para criar a primeira.</p>
      </div>
    );
  } else {
    content = <AccountsList accounts={accounts.data} onEdit={openEdit} onDelete={openDelete} />;
  }

  return (
    <>
      <div className={styles.pageHeader}>
        <div className={styles.titles}>
          <h1>Contas</h1>
          <p>Selecione uma conta para começar.</p>
        </div>
        <Button
          id={ADD_ACCOUNT_BUTTON_ID}
          mode="tertiary"
          text="Adicionar conta"
          icon={Icons.icPlus}
          onClick={openCreate}
        />
      </div>
      {content}
      <p role="status" aria-live="polite" className="visually-hidden">
        {announcement}
      </p>
      {dialog?.type === 'delete' &&
        createPortal(
          <ModalDelete
            key={`delete-${dialog.account.id}`}
            headerName="Excluir conta permanentemente"
            selectedName={dialog.account.name}
            closeConfirmModal={() => closeDialog(dialog)}
            handleDelete={() => confirmDelete(dialog)}
            returnFocus={returnFocus}
          />,
          document.body,
        )}
      {(dialog?.type === 'create' || dialog?.type === 'edit') &&
        createPortal(
          <AccountModal
            key={dialog.type === 'edit' ? `edit-${dialog.account.id}` : 'create'}
            closeModal={() => closeDialog(dialog)}
            createAccount={createAccount}
            editAccount={editAccount}
            editedAccount={dialog.type === 'edit' ? dialog.account : null}
            returnFocus={returnFocus}
          />,
          document.body,
        )}
    </>
  );
}
