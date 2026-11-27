'use strict';

const SHAPE = `
  SELECT r.id, r.user_id AS userId, r.subject_id AS subjectId,
         r.source_session_id AS sourceSessionId, r.topic, r.due_date AS dueDate,
         r.status, r.created_at AS createdAt, r.completed_at AS completedAt,
         sub.name AS subjectName, sub.color AS subjectColor
  FROM reviews r JOIN subjects sub ON sub.id = r.subject_id
`;

function createReviewRepository(db) {
  return {
    list(userId, { status = 'pending', subjectId = null } = {}) {
      const clauses = ['r.user_id = ?'];
      const params = [userId];
      if (status && status !== 'all') {
        clauses.push('r.status = ?');
        params.push(status);
      }
      if (subjectId) {
        clauses.push('r.subject_id = ?');
        params.push(subjectId);
      }
      return db
        .prepare(`${SHAPE} WHERE ${clauses.join(' AND ')} ORDER BY r.due_date ASC, r.created_at ASC`)
        .all(...params);
    },
    findById(id, userId) {
      return db.prepare(`${SHAPE} WHERE r.id = ? AND r.user_id = ?`).get(id, userId) || null;
    },
    create({ id, userId, subjectId, sourceSessionId, topic, dueDate, createdAt }) {
      db.prepare(
        `INSERT INTO reviews (id, user_id, subject_id, source_session_id, topic, due_date, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      ).run(id, userId, subjectId, sourceSessionId, topic, dueDate, createdAt);
      return this.findById(id, userId);
    },
    complete(id, userId, completedAt) {
      db.prepare(
        `UPDATE reviews SET status = 'completed', completed_at = ? WHERE id = ? AND user_id = ?`,
      ).run(completedAt, id, userId);
      return this.findById(id, userId);
    },
    removeBySession(sessionId) {
      db.prepare('DELETE FROM reviews WHERE source_session_id = ?').run(sessionId);
    },
    countPending(userId, today) {
      return db
        .prepare("SELECT COUNT(*) AS total FROM reviews WHERE user_id = ? AND status = 'pending' AND due_date <= ?")
        .get(userId, today).total;
    },
  };
}

module.exports = { createReviewRepository };
