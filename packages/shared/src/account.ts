import { z } from 'zod';

export const ACCOUNT_NAME_MAX_LENGTH = 50;
export const ACCOUNT_DESCRIPTION_MAX_LENGTH = 40;

export const accountMessages = {
  nameRequired: 'Informe o nome da conta.',
  nameTooLong: `O nome deve ter no máximo ${ACCOUNT_NAME_MAX_LENGTH} caracteres.`,
  nameTaken: 'Já existe uma conta com esse nome.',
  descriptionRequired: 'Informe a descrição da conta.',
  descriptionTooLong: `A descrição deve ter no máximo ${ACCOUNT_DESCRIPTION_MAX_LENGTH} caracteres.`,
} as const;

export const accountInputSchema = z.object({
  name: z
    .string({ error: accountMessages.nameRequired })
    .trim()
    .min(1, accountMessages.nameRequired)
    .max(ACCOUNT_NAME_MAX_LENGTH, accountMessages.nameTooLong),
  description: z
    .string({ error: accountMessages.descriptionRequired })
    .trim()
    .min(1, accountMessages.descriptionRequired)
    .max(ACCOUNT_DESCRIPTION_MAX_LENGTH, accountMessages.descriptionTooLong),
});

export type AccountFormValues = z.input<typeof accountInputSchema>;
export type AccountInput = z.output<typeof accountInputSchema>;
export type AccountField = keyof AccountInput;

export interface Account {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}
