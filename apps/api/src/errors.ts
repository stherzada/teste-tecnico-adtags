import type { ErrorRequestHandler, RequestHandler } from 'express';

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
};

export const notFound: RequestHandler = (req, res) => {
  const body: ApiErrorBody = {
    error: { code: 'NOT_FOUND', message: `Rota ${req.method} ${req.path} não encontrada.` },
  };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof SyntaxError && 'body' in err) {
    const body: ApiErrorBody = {
      error: { code: 'INVALID_JSON', message: 'O corpo da requisição não é um JSON válido.' },
    };
    return res.status(400).json(body);
  }

  console.error(err);
  const body: ApiErrorBody = {
    error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' },
  };
  return res.status(500).json(body);
};
