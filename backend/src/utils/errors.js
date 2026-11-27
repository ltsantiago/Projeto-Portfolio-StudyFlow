'use strict';

const STATUS_BY_CODE = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  BUSINESS_RULE: 422,
  INTERNAL_ERROR: 500,
};

class AppError extends Error {
  constructor(code, message, details, status) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details || null;
    this.status = status || STATUS_BY_CODE[code] || 500;
  }
}

const errors = {
  validation: (message, details) => new AppError('VALIDATION_ERROR', message, details),
  unauthorized: (message = 'Credenciais inválidas ou ausentes') =>
    new AppError('UNAUTHORIZED', message),
  notFound: (resource = 'Recurso') =>
    new AppError(
      'NOT_FOUND',
      /não encontrad/i.test(resource) ? resource : `${resource} não encontrado`,
    ),
  conflict: (message, details) => new AppError('CONFLICT', message, details),
  business: (message, details) => new AppError('BUSINESS_RULE', message, details),
};

function notFoundHandler(req, res, next) {
  next(errors.notFound(`Rota ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isKnown = err instanceof AppError;
  const status = isKnown ? err.status : 500;
  const code = isKnown ? err.code : 'INTERNAL_ERROR';
  const message = isKnown ? err.message : 'Erro interno do servidor';

  if (!isKnown) {
    // eslint-disable-next-line no-console
    console.error('[unhandled]', err);
  }

  res.status(status).json({
    error: {
      code,
      message,
      details: isKnown ? err.details : null,
    },
  });
}

module.exports = { AppError, errors, errorHandler, notFoundHandler, STATUS_BY_CODE };
