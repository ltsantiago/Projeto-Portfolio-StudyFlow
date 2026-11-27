'use strict';

const crypto = require('node:crypto');
const { withTransaction } = require('../database');
const { errors } = require('../utils/errors');
const { addDays, computeStreak, todayISO } = require('../utils/date');

const MAX_SESSION_MINUTES = 720;
const MAX_DAILY_MINUTES = 720;
const XP_PER_MINUTE = 10;
const BONUS_STREAK = 5;

function createSessionService({ db, sessions, subjects, reviews, users }) {
  function recalculateXp(userId, dates, onDate, durationMinutes, previousDates = []) {
    const allDates = [...new Set([...dates.filter((date) => !previousDates.includes(date)), onDate])];
    const streak = computeStreak(allDates, onDate, { allowYesterdayAnchor: false });
    const bonusApplied = streak >= BONUS_STREAK;
    const xpEarned = Math.round(durationMinutes * XP_PER_MINUTE * (bonusApplied ? 1.5 : 1));
    return { streak, bonusApplied, xpEarned };
  }

  function ensureBusinessRules(userId, payload, excludeId = null) {
    const daily = sessions.dailyTotal(userId, payload.date, excludeId);
    if (daily + payload.durationMinutes > MAX_DAILY_MINUTES) {
      throw errors.business(
        'Limite diário excedido: o total de estudo em um dia não pode ultrapassar 720 minutos (12h).',
        { dailyMinutes: daily, requestedMinutes: payload.durationMinutes },
      );
    }
    const overlaps = sessions.overlapping(
      userId,
      payload.date,
      payload.startTime,
      payload.durationMinutes,
      excludeId,
    );
    if (overlaps.length > 0) {
      throw errors.conflict('A sessão se sobrepõe a outra sessão registrada no mesmo dia.', {
        conflictingSessions: overlaps,
      });
    }
  }

  function scheduleReview(userId, session) {
    if (session.type !== 'teoria') return null;
    return reviews.create({
      id: crypto.randomUUID(),
      userId,
      subjectId: session.subjectId,
      sourceSessionId: session.id,
      topic: session.topic,
      dueDate: addDays(session.date, 7),
      createdAt: new Date().toISOString(),
    });
  }

  return {
    list(userId, filters = {}) {
      return sessions.list(userId, filters).map((session) => ({
        ...session,
        bonusApplied: Boolean(session.bonusApplied),
      }));
    },

    get(userId, id) {
      const session = sessions.findById(id, userId);
      if (!session) throw errors.notFound('Sessão de estudo não encontrada');
      return { ...session, bonusApplied: Boolean(session.bonusApplied) };
    },

    create(userId, payload, now = new Date()) {
      const today = todayISO(now);
      if (payload.date > today) {
        throw errors.business('Não é permitido registrar sessões com data futura.', {
          date: payload.date,
          today,
        });
      }
      if (payload.durationMinutes > MAX_SESSION_MINUTES) {
        throw errors.business('Uma única sessão não pode ultrapassar 720 minutos (12h).', {
          durationMinutes: payload.durationMinutes,
        });
      }
      if (!subjects.findById(payload.subjectId, userId)) throw errors.notFound('Matéria não encontrada');

      return withTransaction(db, () => {
        ensureBusinessRules(userId, payload);
        const { bonusApplied, xpEarned } = recalculateXp(
          userId,
          sessions.studyDates(userId),
          payload.date,
          payload.durationMinutes,
        );
        const session = sessions.create({
          id: crypto.randomUUID(),
          userId,
          subjectId: payload.subjectId,
          date: payload.date,
          durationMinutes: payload.durationMinutes,
          topic: payload.topic,
          type: payload.type,
          startTime: payload.startTime || null,
          xpEarned,
          bonusApplied,
          createdAt: now.toISOString(),
        });
        users.addXp(userId, xpEarned);
        const review = scheduleReview(userId, session);
        return { session: { ...session, bonusApplied }, xpEarned, bonusApplied, review };
      });
    },

    update(userId, id, changes, now = new Date()) {
      const existing = sessions.findById(id, userId);
      if (!existing) throw errors.notFound('Sessão de estudo não encontrada');
      const next = {
        subjectId: changes.subjectId ?? existing.subjectId,
        date: changes.date ?? existing.date,
        durationMinutes: changes.durationMinutes ?? existing.durationMinutes,
        topic: changes.topic ?? existing.topic,
        type: changes.type ?? existing.type,
        startTime: changes.startTime !== undefined ? changes.startTime : existing.startTime,
      };

      const today = todayISO(now);
      if (next.date > today) {
        throw errors.business('Não é permitido registrar sessões com data futura.', {
          date: next.date,
          today,
        });
      }
      if (next.durationMinutes > MAX_SESSION_MINUTES) {
        throw errors.business('Uma única sessão não pode ultrapassar 720 minutos (12h).');
      }
      if (!subjects.findById(next.subjectId, userId)) throw errors.notFound('Matéria não encontrada');

      return withTransaction(db, () => {
        ensureBusinessRules(userId, next, id);
        const others = sessions
          .studyDates(userId)
          .filter((date) => date !== existing.date);
        const { bonusApplied, xpEarned } = recalculateXp(
          userId,
          others,
          next.date,
          next.durationMinutes,
        );
        const session = sessions.update(id, userId, {
          ...next,
          xpEarned,
          bonusApplied,
        });
        users.addXp(userId, xpEarned - existing.xpEarned);

        reviews.removeBySession(id);
        const review = scheduleReview(userId, session);
        return {
          session: { ...session, bonusApplied },
          xpDelta: xpEarned - existing.xpEarned,
          bonusApplied,
          review,
        };
      });
    },

    remove(userId, id) {
      const existing = sessions.findById(id, userId);
      if (!existing) throw errors.notFound('Sessão de estudo não encontrada');
      return withTransaction(db, () => {
        if (!sessions.remove(id, userId)) throw errors.notFound('Sessão de estudo não encontrada');
        reviews.removeBySession(id);
        users.addXp(userId, -existing.xpEarned);
        return true;
      });
    },
  };
}

module.exports = { createSessionService, MAX_SESSION_MINUTES, MAX_DAILY_MINUTES, BONUS_STREAK };
