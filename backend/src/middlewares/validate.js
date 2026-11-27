'use strict';

const { errors } = require('../utils/errors');
const { isDateString, isTimeString } = require('../utils/date');

const TYPES = ['teoria', 'exercicios', 'revisao'];
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value, field, { min = 1, max = 120 } = {}) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (result.length < min || result.length > max) {
    throw errors.validation(`${field} deve ter entre ${min} e ${max} caracteres.`, { field });
  }
  return result;
}

function integer(value, field, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const result = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(result) || result < min || result > max) {
    throw errors.validation(`${field} deve ser um inteiro entre ${min} e ${max}.`, { field });
  }
  return result;
}

function run(validator) {
  return (req, res, next) => {
    try {
      req.validated = validator(req);
      next();
    } catch (error) {
      next(error);
    }
  };
}

const validateRegister = run((req) => {
  const name = text(req.body?.name, 'name', { min: 2, max: 80 });
  const email = text(req.body?.email, 'email', { max: 120 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw errors.validation('E-mail inválido.', { field: 'email' });
  const password = text(req.body?.password, 'password', { min: 8, max: 72 });
  return { name, email, password };
});

const validateLogin = run((req) => ({
  email: text(req.body?.email, 'email', { max: 120 }).toLowerCase(),
  password: text(req.body?.password, 'password', { min: 1, max: 72 }),
}));

const validateSubject = run((req) => {
  const name = text(req.body?.name, 'name', { min: 2, max: 80 });
  const color = text(req.body?.color, 'color', { min: 7, max: 7 });
  if (!COLOR_RE.test(color)) {
    throw errors.validation('color deve estar no formato hexadecimal #RRGGBB.', { field: 'color' });
  }
  const weeklyGoalMinutes = integer(req.body?.weeklyGoalMinutes, 'weeklyGoalMinutes', {
    min: 1,
    max: 10080,
  });
  return { name, color, weeklyGoalMinutes };
});

const validateSubjectUpdate = run((req) => {
  const result = {};
  if (req.body?.name !== undefined) result.name = text(req.body.name, 'name', { min: 2, max: 80 });
  if (req.body?.color !== undefined) {
    result.color = text(req.body.color, 'color', { min: 7, max: 7 });
    if (!COLOR_RE.test(result.color)) {
      throw errors.validation('color deve estar no formato hexadecimal #RRGGBB.', { field: 'color' });
    }
  }
  if (req.body?.weeklyGoalMinutes !== undefined) {
    result.weeklyGoalMinutes = integer(req.body.weeklyGoalMinutes, 'weeklyGoalMinutes', {
      min: 1,
      max: 10080,
    });
  }
  if (Object.keys(result).length === 0) {
    throw errors.validation('Informe ao menos um campo para atualizar.');
  }
  return result;
});

function validateSessionFields(body, { partial = false } = {}) {
  const result = {};
  if (!partial || body.subjectId !== undefined) {
    result.subjectId = text(body?.subjectId, 'subjectId', { min: 1, max: 80 });
  }
  if (!partial || body.date !== undefined) {
    result.date = text(body?.date, 'date', { min: 10, max: 10 });
    if (!isDateString(result.date)) {
      throw errors.validation('date deve estar no formato YYYY-MM-DD.', { field: 'date' });
    }
  }
  if (!partial || body.durationMinutes !== undefined) {
    // O limite de 720 min é uma regra de negócio (422), aplicada no service.
    result.durationMinutes = integer(body?.durationMinutes, 'durationMinutes', {
      min: 1,
      max: 10080,
    });
  }
  if (!partial || body.topic !== undefined) {
    result.topic = text(body?.topic, 'topic', { min: 2, max: 120 });
  }
  if (!partial || body.type !== undefined) {
    result.type = text(body?.type, 'type', { min: 1, max: 20 }).toLowerCase();
    if (!TYPES.includes(result.type)) {
      throw errors.validation('type deve ser teoria, exercicios ou revisao.', { field: 'type' });
    }
  }
  if (body.startTime !== undefined && body.startTime !== null && body.startTime !== '') {
    if (!isTimeString(body.startTime)) {
      throw errors.validation('startTime deve estar no formato HH:mm.', { field: 'startTime' });
    }
    result.startTime = body.startTime;
  } else if (!partial) {
    result.startTime = null;
  }
  return result;
}

const validateSession = run((req) => validateSessionFields(req.body || {}));
const validateSessionUpdate = run((req) => {
  const result = validateSessionFields(req.body || {}, { partial: true });
  if (Object.keys(result).length === 0) {
    throw errors.validation('Informe ao menos um campo para atualizar.');
  }
  return result;
});

const validateSessionQuery = run((req) => {
  const result = {};
  if (req.query.subjectId) result.subjectId = String(req.query.subjectId);
  if (req.query.type) {
    result.type = String(req.query.type).toLowerCase();
    if (!TYPES.includes(result.type)) throw errors.validation('type inválido.', { field: 'type' });
  }
  for (const field of ['from', 'to']) {
    if (req.query[field]) {
      result[field] = String(req.query[field]);
      if (!isDateString(result[field])) {
        throw errors.validation(`${field} deve estar no formato YYYY-MM-DD.`, { field });
      }
    }
  }
  if (result.from && result.to && result.from > result.to) {
    throw errors.validation('from não pode ser posterior a to.');
  }
  return result;
});

const validateDashboardQuery = run((req) => {
  const period = req.query.period ? String(req.query.period).toLowerCase() : 'week';
  if (!['week', 'month'].includes(period)) {
    throw errors.validation('period deve ser week ou month.', { field: 'period' });
  }
  const result = { period };
  if (req.query.subjectId) result.subjectId = String(req.query.subjectId);
  return result;
});

const validateReviewQuery = run((req) => {
  const status = req.query.status ? String(req.query.status).toLowerCase() : 'pending';
  if (!['pending', 'completed', 'all'].includes(status)) {
    throw errors.validation('status deve ser pending, completed ou all.', { field: 'status' });
  }
  const result = { status };
  if (req.query.subjectId) result.subjectId = String(req.query.subjectId);
  return result;
});

module.exports = {
  run,
  validateRegister,
  validateLogin,
  validateSubject,
  validateSubjectUpdate,
  validateSession,
  validateSessionUpdate,
  validateSessionQuery,
  validateDashboardQuery,
  validateReviewQuery,
  TYPES,
};
