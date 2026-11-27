'use strict';

const crypto = require('node:crypto');
const { errors } = require('../utils/errors');
const { addDays, mondayOf, todayISO } = require('../utils/date');

function createSubjectService({ subjects, sessions }) {
  function decorate(subject, from, to) {
    const stats = sessions.aggregateBySubject(subject.userId, from, to).find((row) => row.id === subject.id);
    const minutes = stats ? stats.minutes : 0;
    return {
      ...subject,
      minutesInPeriod: minutes,
      sessionsInPeriod: stats ? stats.sessionsCount : 0,
      weeklyProgressPercent: Math.min(
        100,
        Math.round((minutes / subject.weeklyGoalMinutes) * 100),
      ),
    };
  }

  return {
    list(userId, referenceDate = todayISO()) {
      const from = mondayOf(referenceDate);
      const to = addDays(from, 6);
      return subjects.list(userId).map((subject) => decorate(subject, from, to));
    },

    get(userId, id, referenceDate = todayISO()) {
      const subject = subjects.findById(id, userId);
      if (!subject) throw errors.notFound('Matéria não encontrada');
      return decorate(subject, mondayOf(referenceDate), addDays(mondayOf(referenceDate), 6));
    },

    create(userId, payload) {
      return subjects.create({
        id: crypto.randomUUID(),
        userId,
        name: payload.name,
        color: payload.color,
        weeklyGoalMinutes: payload.weeklyGoalMinutes,
        createdAt: new Date().toISOString(),
      });
    },

    update(userId, id, changes) {
      if (!subjects.findById(id, userId)) throw errors.notFound('Matéria não encontrada');
      return subjects.update(id, userId, {
        ...(changes.name !== undefined && { name: changes.name }),
        ...(changes.color !== undefined && { color: changes.color }),
        ...(changes.weeklyGoalMinutes !== undefined && {
          weekly_goal_minutes: changes.weeklyGoalMinutes,
        }),
      });
    },

    remove(userId, id) {
      if (!subjects.remove(id, userId)) throw errors.notFound('Matéria não encontrada');
      return true;
    },
  };
}

module.exports = { createSubjectService };
