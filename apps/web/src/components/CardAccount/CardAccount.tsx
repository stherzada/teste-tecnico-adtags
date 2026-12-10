import React from 'react';
import { Icons } from '../Icons/Icons';
import styles from './styles.module.scss';
import { Link } from 'react-router-dom';

const CardAccount: React.FC<ICardAccountProps> = ({
  name,
  description,
  id,
  selectedId,
  handleEditAccount,
  editModal,
  handleDeleteAccount,
}) => {
  return (
    <div className={styles.cardAccount}>
      <header>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '1rem', width: '100%', minWidth: 0 }}
        >
          <img src={Icons['iconCard']} alt="" />
          <div className={styles.textWrapper}>
            <p title={name}>{name}</p>
            <span title={description}>{description}</span>
          </div>
        </div>
        <div className={styles.dropdown}>
          <button
            type="button"
            className={styles.dropdownToggle}
            aria-label={`Opções da conta ${name}`}
            aria-expanded={selectedId === id}
            aria-controls={selectedId === id ? `account-actions-${id}` : undefined}
            onClick={() => handleEditAccount(id, name, description)}
          >
            {Icons['iconMoreVertical']}
          </button>

          {selectedId === id && (
            <div id={`account-actions-${id}`} className={styles.dropdownContent}>
              <button type="button" onClick={() => editModal?.(id, name, description)}>
                {Icons['IcEdit']} Editar
              </button>
              <button type="button" onClick={() => handleDeleteAccount?.(id)}>
                {Icons['IcDelete']} Excluir
              </button>
            </div>
          )}
        </div>
      </header>
      <Link to={`/contas/${name}/${id}`} aria-label={`Acessar conta ${name}`}>
        Acessar {Icons['iconArrowRight']}
      </Link>
    </div>
  );
};

export default CardAccount;
