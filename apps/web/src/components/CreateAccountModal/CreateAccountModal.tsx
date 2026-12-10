import React, { useState } from 'react';

import styles from './styles.module.scss';
import Button from '../Button/button';
import { Icons } from '../Icons/Icons';
import { useForm, type FieldError, type UseFormRegisterReturn } from 'react-hook-form';
import { UseMutationResult } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  accountInputSchema,
  type AccountField,
  type AccountFormValues,
  type AccountInput,
} from '@adtags/shared';
import { ApiError } from '../../services/http';
import { useDialog } from '../../hooks/useDialog';

interface IAccountModalProps {
  closeModal: () => void;
  createAccount: UseMutationResult<unknown, Error, IFormProps, unknown>;
  editAccount?: UseMutationResult<unknown, Error, IFormProps, unknown>;
  editedAccount?: { id: number; name: string; description: string } | null;
  returnFocus?: () => HTMLElement | null;
}

interface IFieldProps {
  id: AccountField;
  label: string;
  hint: string;
  placeholder: string;
  error?: FieldError;
  registration: UseFormRegisterReturn;
  maxLength?: number;
  initialFocus?: boolean;
}

const UNEXPECTED_ERROR = 'Não foi possível salvar a conta. Tente novamente.';
const ACCOUNT_FIELDS: AccountField[] = ['name', 'description'];

const Field: React.FC<IFieldProps> = ({
  id,
  label,
  hint,
  placeholder,
  error,
  registration,
  maxLength,
  initialFocus,
}) => {
  const describedBy = error ? `${id}-error` : `${id}-hint`;

  return (
    <div className={styles.input_wrapper}>
      <label htmlFor={id}>
        {label}
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      </label>
      <input
        type="text"
        id={id}
        {...registration}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        aria-required="true"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        data-autofocus={initialFocus ? '' : undefined}
      />
      {error ? (
        <span id={describedBy} className={styles.error}>
          {error.message}
        </span>
      ) : (
        <span id={describedBy}>{hint}</span>
      )}
    </div>
  );
};

const AccountModal: React.FC<IAccountModalProps> = ({
  closeModal,
  createAccount,
  editAccount,
  editedAccount,
  returnFocus,
}) => {
  const dialogRef = useDialog<HTMLDivElement>({ onClose: closeModal, returnFocus });
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues, unknown, AccountInput>({
    resolver: zodResolver(accountInputSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      name: editedAccount ? editedAccount.name : '',
      description: editedAccount ? editedAccount.description : '',
    },
  });

  const showServerError = (error: unknown) => {
    if (!(error instanceof ApiError)) {
      setFormError(UNEXPECTED_ERROR);
      return;
    }

    const invalidFields = ACCOUNT_FIELDS.filter((field) => error.fields?.[field]);
    if (invalidFields.length === 0) {
      setFormError(error.message);
      return;
    }

    invalidFields.forEach((field, index) => {
      setError(
        field,
        { type: 'server', message: error.fields?.[field] },
        { shouldFocus: index === 0 },
      );
    });
  };

  const onSubmit = async (data: AccountInput) => {
    setFormError(null);
    try {
      if (editedAccount) {
        await editAccount?.mutateAsync({
          name: data.name,
          description: data.description,
          id: editedAccount.id,
        });
      } else {
        await createAccount.mutateAsync({
          name: data.name,
          description: data.description,
        });
      }
      closeModal();
    } catch (error) {
      showServerError(error);
    }
  };

  const submitText = editedAccount
    ? isSubmitting
      ? 'Salvando…'
      : 'Salvar alterações'
    : isSubmitting
      ? 'Criando…'
      : 'Criar conta';

  return (
    <div className={styles.addAccountModal}>
      <div
        ref={dialogRef}
        className={styles.container}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
      >
        <header className={styles.headerModal}>
          {Icons['iconPersonAdd']}
          <h2 id="account-modal-title">
            {editedAccount ? 'Editar conta' : 'Adicionar nova conta'}
          </h2>
          <button type="button" aria-label="Fechar" onClick={closeModal}>
            {Icons['IcClose']}
          </button>
        </header>
        <form className={styles.form} noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className={styles.bodyModal}>
            <Field
              id="name"
              label="Nome da conta"
              hint="Escolha um nome único, simples e fácil de ser lembrado."
              placeholder="Ex.: AdOps"
              error={errors.name}
              registration={register('name')}
              initialFocus
            />
            <Field
              id="description"
              label="Descrição da conta"
              hint="A descrição deve ser curta. Máximo de 40 caracteres."
              placeholder="Ex.: Conta que gerencia tais classes de repositórios."
              error={errors.description}
              registration={register('description')}
              maxLength={40}
            />
            {formError && (
              <p role="alert" className={styles.formError}>
                {formError}
              </p>
            )}
          </div>
          <footer className={styles.footerModal}>
            <Button mode="tertiary" text="Voltar" onClick={closeModal} />
            <Button mode="primary" text={submitText} type="submit" disabled={isSubmitting} />
          </footer>
        </form>
      </div>
    </div>
  );
};

export default AccountModal;
