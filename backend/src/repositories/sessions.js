'use strict';

const { timeToMinutes } = require('../utils/date');

const SHAPE = `
  SELECT s.id, s.user_id AS userId, s.subject_id AS subjectId, s.session_date AS date,
         s.duration_minutes AS durationMinutes, s.topic, s.study_type AS type,
         s.start_time AS startTime, s.xp_earned AS xpEarned, s.bonus_applied AS bonusApplied,
         s.created_at AS createdAt, sub.name AS subjectName, sub.color AS subjectColor
  FROM study_sessions s
  JOIN subjects sub ON sub.id = s.subject_id
`;

function createSessionRepository(db) {
  return {
    list(userId, filters = {}) {
      const clauses = ['s.user_id = ?'];
      const params = [userId];
      if (filters.subjectId) {
        clauses.push('s.subject_id = ?');
        params.push(filters.subjectId);
      }
      if (filters.type) {
        clauses.push('s.study_type = ?');
        params.push(filters.type);
      }
      if (filters.from) {
        clauses.push('s.session_date >= ?');
        params.push(filters.from);
      }
      if (filters.to) {
        clauses.push('s.session_date <= ?');
        params.push(filters.to);
      }
      return db
        .prepare(`${SHAPE} WHERE ${clauses.join(' AND ')} ORDER BY s.session_date DESC, s.created_at DESC`)
        .all(...params);
    },
    findById(id, userId) {
      return db.prepare(`${SHAPE} WHERE s.id = ? AND s.user_id = ?`).get(id, userId) || null;
    },
    create({ id, userId, subjectId, date, durationMinutes, topic, type, startTime, xpEarned, bonusApplied, createdAt }) {
      db.prepare(
        `INSERT INTO study_sessions
          (id, user_id, subject_id, session_date, duration_minutes, topic, study_type,
           start_time, xp_earned, bonus_applied, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id, userId, subjectId, date, durationMinutes, topic, type, startTime || null,
        xpEarned, bonusApplied ? 1 : 0, createdAt,
      );
      return this.findById(id, userId);
    },
    update(id, userId, changes) {
      const mapping = {
        subjectId: 'subject_id',
        date: 'session_date',
        durationMinutes: 'duration_minutes',
        topic: 'topic',
        type: 'study_type',
        startTime: 'start_time',
        xpEarned: 'xp_earned',
        bonusApplied: 'bonus_applied',
      };
      const keys = Object.keys(changes).filter((key) => mapping[key]);
      if (keys.length === 0) return this.findById(id, userId);
      const columns = keys.map((key) => `${mapping[key]} = ?`).join(', ');
      db.prepare(`UPDATE study_sessions SET ${columns} WHERE id = ? AND user_id = ?`).run(
        ...keys.map((key) => {
          const value = changes[key];
          return key === 'bonusApplied' ? (value ? 1 : 0) : value ?? null;
        }),
        id,
        userId,
      );
      return this.findById(id, userId);
    },
    remove(id, userId) {
      return db.prepare('DELETE FROM study_sessions WHERE id = ? AND user_id = ?').run(id, userId)
        .changes > 0;
    },
    studyDates(userId) {
      return db
        .prepare('SELECT DISTINCT session_date AS date FROM study_sessions WHERE user_id = ? ORDER BY date')
        .all(userId)
        .map((row) => row.date);
    },
    dailyTotal(userId, date, excludeId = null) {
      const row = db
        .prepare(
          `SELECT COALESCE(SUM(duration_minutes), 0) AS total FROM study_sessions
           WHERE user_id = ? AND session_date = ? AND id <> ?`,
        )
        .get(userId, date, excludeId || '');
      return row.total;
    },
    /** Sessões com horário inicial no mesmo dia cujos intervalos se cruzam. */
    overlapping(userId, date, startTime, durationMinutes, excludeId = null) {
      if (!startTime) return [];
      const start = timeToMinutes(startTime);
      const end = start + durationMinutes;
      return db
        .prepare(
          `SELECT id, topic, start_time AS startTime, duration_minutes AS durationMinutes
           FROM study_sessions
           WHERE user_id = ? AND session_date = ? AND start_time IS NOT NULL AND id <> ?`,
        )
        .all(userId, date, excludeId || '')
        .filter((session) => {
          const otherStart = timeToMinutes(session.startTime);
          const otherEnd = otherStart + session.durationMinutes;
          return start < otherEnd && end > otherStart;
        });
    },
    totalMinutes(userId, from, to, subjectId = null) {
      const clauses = ['user_id = ?', 'session_date >= ?', 'session_date <= ?'];
      const params = [userId, from, to];
      if (subjectId) {
        clauses.push('subject_id = ?');
        params.push(subjectId);
      }
      const row = db
        .prepare(`SELECT COALESCE(SUM(duration_minutes), 0) AS total FROM study_sessions WHERE ${clauses.join(' AND ')}`)
        .get(...params);
      return row.total;
    },
    aggregateBySubject(userId, from, to) {
      return db
        .prepare(
          `SELECT sub.id, sub.name, sub.color, sub.weekly_goal_minutes AS weeklyGoalMinutes,
                  COALESCE(SUM(s.duration_minutes), 0) AS minutes, COUNT(s.id) AS sessionsCount
           FROM subjects sub
           LEFT JOIN study_sessions s ON s.subject_id = sub.id AND s.session_date BETWEEN ? AND ?
           WHERE sub.user_id = ?
           GROUP BY sub.id ORDER BY sub.created_at ASC`,
        )
        .all(from, to, userId);
    },
    timeline(userId, from, to, subjectId = null) {
      const clauses = ['user_id = ?', 'session_date >= ?', 'session_date <= ?'];
      const params = [userId, from, to];
      if (subjectId) {
        clauses.push('subject_id = ?');
        params.push(subjectId);
      }
      return db
        .prepare(
          `SELECT session_date AS date, SUM(duration_minutes) AS minutes, COUNT(*) AS sessions
           FROM study_sessions WHERE ${clauses.join(' AND ')}
           GROUP BY session_date ORDER BY session_date ASC`,
        )
        .all(...params);
    },
    count(userId) {
      return db.prepare('SELECT COUNT(*) AS total FROM study_sessions WHERE user_id = ?').get(userId).total;
    },
  };
}

module.exports = { createSessionRepository };
