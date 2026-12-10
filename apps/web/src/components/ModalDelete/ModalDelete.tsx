import { useState } from 'react';

import { Icons } from '../Icons/Icons';
import icCancelFilled from '/ic-cancel-filled.png';

import styles from './styles.module.scss';
import Button from '../Button/button';
import { useDialog } from '../../hooks/useDialog';

interface IModalDeleteProps {
  closeConfirmModal: () => void;
  handleDelete: () => unknown;
  selectedName?: string | null;
  isTag?: boolean;
  headerName?: string;
  question?: string;
  returnFocus?: () => HTMLElement | null;
}

const UNEXPECTED_ERROR = 'Não foi possível excluir. Tente novamente.';

const ModalDelete: React.FC<IModalDeleteProps> = ({
  closeConfirmModal,
  handleDelete,
  selectedName,
  isTag = false,
  headerName,
  question,
  returnFocus,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (!isDeleting) closeConfirmModal();
  };

  const dialogRef = useDialog<HTMLDivElement>({ onClose: close, returnFocus });

  const confirm = async () => {
    setError(null);
    setIsDeleting(true);
    dialogRef.current?.focus();
    try {
      await handleDelete();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : UNEXPECTED_ERROR);
      setIsDeleting(false);
    }
  };

  return (
    <div className={styles.modal_delete}>
      <div onClick={close} className={styles.modal_overlay} aria-hidden="true"></div>
      <div
        ref={dialogRef}
        className={styles.confirm_delete}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        aria-describedby="delete-modal-description"
        aria-busy={isDeleting}
        tabIndex={-1}
      >
        <div className={styles.header_modal}>
          <div className={styles.header_text}>
            <img src={icCancelFilled} alt="" />
            <h4 id="delete-modal-title">{headerName ?? 'Excluir item Permanentemente'}</h4>
          </div>

          <button
            type="button"
            className={styles.close_button}
            aria-label="Fechar"
            disabled={isDeleting}
            onClick={close}
          >
            {Icons['IcClose']}
          </button>
        </div>
        <div id="delete-modal-description" className={styles.text}>
          <p>
            {question ?? (
              <>
                Tem certeza que deseja excluir {isTag ? 'a tag' : 'a conta'}{' '}
                <span>“{selectedName}”</span>?
              </>
            )}
          </p>
          <p>Essa ação não poderá ser desfeita.</p>
        </div>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <div className={styles.modal_buttons}>
          <Button
            onClick={close}
            mode="quarternary"
            text="Voltar"
            disabled={isDeleting}
            data-autofocus=""
            style={{ color: '#3255e2', width: '67px', height: '35px', border: '1px solid #3256e2' }}
          />
          <Button
            onClick={() => void confirm()}
            mode="primary"
            text={isDeleting ? 'Excluindo…' : 'Confirmar'}
            disabled={isDeleting}
            style={{ minWidth: '97px', height: '35px', border: '1px solid #3256e2' }}
          />
        </div>
      </div>
    </div>
  );
};

export default ModalDelete;
