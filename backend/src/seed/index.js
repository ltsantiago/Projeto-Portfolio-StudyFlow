'use strict';

const { addDays, todayISO } = require('../utils/date');

const TEST_PASSWORD = 'Senha123!';

/**
 * Semeadura determinística (datas relativas ao dia da execução).
 * 3 usuários, 4 matérias, 10 sessões e revisões derivadas das sessões de teoria.
 */
function seedDatabase({ auth, subjects, sessions }, now = new Date()) {
  const today = todayISO(now);
  const day = (offset) => addDays(today, offset);

  const ana = auth.register({
    name: 'Ana Iniciante',
    email: 'ana@exemplo.com',
    password: TEST_PASSWORD,
  }).user;
  const bruno = auth.register({
    name: 'Bruno Intermediário',
    email: 'bruno@exemplo.com',
    password: TEST_PASSWORD,
  }).user;
  const carla = auth.register({
    name: 'Carla Avançada',
    email: 'carla@exemplo.com',
    password: TEST_PASSWORD,
  }).user;

  const matematica = subjects.create(ana.id, {
    name: 'Matemática',
    color: '#8B5CF6',
    weeklyGoalMinutes: 300,
  });
  const algoritmos = subjects.create(bruno.id, {
    name: 'Algoritmos',
    color: '#3B82F6',
    weeklyGoalMinutes: 420,
  });
  const ingles = subjects.create(bruno.id, {
    name: 'Inglês',
    color: '#F59E0B',
    weeklyGoalMinutes: 180,
  });
  const estruturas = subjects.create(carla.id, {
    name: 'Estruturas de Dados',
    color: '#10B981',
    weeklyGoalMinutes: 600,
  });

  const entries = [
    // Bruno: histórico intermediário, sem ofensiva longa.
    [bruno.id, algoritmos.id, day(-2), 90, 'Complexidade assintótica', 'teoria', '19:00'],
    [bruno.id, algoritmos.id, day(-1), 60, 'Ordenação e busca', 'exercicios', '19:30'],
    [bruno.id, ingles.id, day(-4), 45, 'Present perfect', 'revisao', '08:00'],
    // Carla: 7 dias consecutivos terminando ontem => ofensiva ativa e bônus de XP.
    [carla.id, estruturas.id, day(-7), 90, 'Listas encadeadas', 'teoria', '09:00'],
    [carla.id, estruturas.id, day(-6), 60, 'Listas duplamente encadeadas', 'exercicios', '14:00'],
    [carla.id, estruturas.id, day(-5), 75, 'Pilhas e filas', 'teoria', '09:00'],
    [carla.id, estruturas.id, day(-4), 45, 'Listas encadeadas', 'revisao', '20:00'],
    [carla.id, estruturas.id, day(-3), 60, 'Pilhas e filas', 'exercicios', '14:00'],
    [carla.id, estruturas.id, day(-2), 80, 'Árvores binárias', 'teoria', '09:00'],
    [carla.id, estruturas.id, day(-1), 50, 'Árvores binárias', 'revisao', '20:00'],
  ];

  const created = entries.map(([userId, subjectId, date, durationMinutes, topic, type, startTime]) =>
    sessions.create(userId, { subjectId, date, durationMinutes, topic, type, startTime }, now));

  return {
    users: [ana, bruno, carla],
    subjects: [matematica, algoritmos, ingles, estruturas],
    sessions: created,
    password: TEST_PASSWORD,
  };
}

module.exports = { seedDatabase, TEST_PASSWORD };
