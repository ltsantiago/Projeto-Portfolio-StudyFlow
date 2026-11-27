'use strict';

const { errors } = require('../utils/errors');
const { addDays, computeStreak, minutesToHours, mondayOf, rangeForPeriod, todayISO } = require('../utils/date');

function createDashboardService({ sessions, subjects, reviews, users }) {
  return {
    get(userId, { period = 'week', subjectId = null, today = todayISO() } = {}) {
      if (subjectId && !subjects.findById(subjectId, userId)) throw errors.notFound('Matéria não encontrada');
      const range = rangeForPeriod(period, today);
      const week = { from: mondayOf(today), to: addDays(mondayOf(today), 6) };

      const minutes = sessions.totalMinutes(userId, range.from, range.to, subjectId);
      const weeklyMinutes = sessions.totalMinutes(userId, week.from, week.to, subjectId);
      const goalRows = subjects.list(userId).filter((subject) => !subjectId || subject.id === subjectId);
      const weeklyGoalMinutes = goalRows.reduce((sum, subject) => sum + subject.weeklyGoalMinutes, 0);

      const weeklyBySubject = new Map(
        sessions
          .aggregateBySubject(userId, week.from, week.to)
          .map((row) => [row.id, row.minutes]),
      );
      const bySubject = sessions.aggregateBySubject(userId, range.from, range.to).map((row) => ({
        id: row.id,
        name: row.name,
        color: row.color,
        minutes: row.minutes,
        hours: minutesToHours(row.minutes),
        sessionsCount: row.sessionsCount,
        weeklyGoalMinutes: row.weeklyGoalMinutes,
        weeklyMinutes: weeklyBySubject.get(row.id) || 0,
        weeklyProgressPercent: Math.min(
          100,
          Math.round(((weeklyBySubject.get(row.id) || 0) / row.weeklyGoalMinutes) * 100),
        ),
      }));

      const timelineMap = new Map(
        sessions.timeline(userId, range.from, range.to, subjectId).map((row) => [row.date, row.minutes]),
      );
      const timeline = [];
      for (let date = range.from; date <= range.to; date = addDays(date, 1)) {
        timeline.push({ date, minutes: timelineMap.get(date) || 0 });
      }

      const user = users.findById(userId);
      const xp = user ? user.xp : 0;

      return {
        period,
        range,
        totals: {
          minutes,
          hours: minutesToHours(minutes),
          sessionsCount: sessions.list(userId, { ...range, subjectId }).length,
        },
        goal: {
          weeklyGoalMinutes,
          weeklyMinutes,
          weeklyHours: minutesToHours(weeklyMinutes),
          weeklyProgressPercent: weeklyGoalMinutes
            ? Math.min(100, Math.round((weeklyMinutes / weeklyGoalMinutes) * 100))
            : 0,
        },
        streak: computeStreak(sessions.studyDates(userId), today),
        xp: {
          total: xp,
          level: Math.floor(xp / 500) + 1,
          xpToNextLevel: 500 - (xp % 500),
        },
        reviewsDue: reviews.countPending(userId, today),
        bySubject: subjectId ? bySubject.filter((row) => row.id === subjectId) : bySubject,
        timeline,
      };
    },
  };
}

module.exports = { createDashboardService };
