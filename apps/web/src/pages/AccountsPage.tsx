import type { Account } from '@adtags/shared';

import Button from '../components/Button/button';
import CardAccount from '../components/CardAccount/CardAccount';
import { Icons } from '../components/Icons/Icons';
import { useAccounts } from '../features/accounts/api';
import { useAccountMenu } from '../features/accounts/useAccountMenu';
import styles from './AccountsPage.module.scss';

const SKELETON_CARDS = 4;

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
}

function AccountsList({ accounts }: AccountsListProps) {
  const menu = useAccountMenu();

  return (
    <ul className={styles.grid}>
      {accounts.map((account) => (
        <li key={account.id}>
          <CardAccount
            id={account.id}
            name={account.name}
            description={account.description}
            selectedId={menu.openId}
            handleEditAccount={menu.toggle}
            editModal={menu.close}
            handleDeleteAccount={menu.close}
          />
        </li>
      ))}
    </ul>
  );
}

export function AccountsPage() {
  const accounts = useAccounts();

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
    content = <AccountsList accounts={accounts.data} />;
  }

  return (
    <>
      <div className={styles.pageHeader}>
        <div className={styles.titles}>
          <h1>Contas</h1>
          <p>Selecione uma conta para começar.</p>
        </div>
        <Button mode="tertiary" text="Adicionar conta" icon={Icons.icPlus} />
      </div>
      {content}
    </>
  );
}
