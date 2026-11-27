'use strict';

const users = {
  ana: { email: 'ana@exemplo.com', name: 'Ana Iniciante' },
  bruno: { email: 'bruno@exemplo.com', name: 'Bruno Intermediário' },
  carla: { email: 'carla@exemplo.com', name: 'Carla Avançada' },
};

const newUser = (suffix = Date.now()) => ({
  name: 'Usuário de Teste',
  email: `teste-${suffix}@exemplo.com`,
  password: 'Senha123!',
});

const subject = (overrides = {}) => ({
  name: 'Biologia',
  color: '#EC4899',
  weeklyGoalMinutes: 180,
  ...overrides,
});

const session = (subjectId, overrides = {}) => ({
  subjectId,
  date: new Date().toISOString().slice(0, 10),
  durationMinutes: 60,
  topic: 'Genética mendeliana',
  type: 'teoria',
  ...overrides,
});

module.exports = { users, newUser, subject, session };
