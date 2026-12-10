import { z } from 'zod';

export const API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'NAME_TAKEN',
  'NOT_FOUND',
  'INVALID_JSON',
  'INTERNAL_ERROR',
] as const;

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(API_ERROR_CODES),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;
export type ApiErrorCode = ApiErrorBody['error']['code'];
export type FieldErrors = Record<string, string>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.join('.');
    if (field && !(field in fields)) fields[field] = issue.message;
  }
  return fields;
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return apiErrorBodySchema.safeParse(value).success;
}
