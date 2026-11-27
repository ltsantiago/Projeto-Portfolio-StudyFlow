'use strict';

const SHAPE = `
  SELECT id, user_id AS userId, name, color, weekly_goal_minutes AS weeklyGoalMinutes,
         created_at AS createdAt
  FROM subjects
`;

function createSubjectRepository(db) {
  return {
    list(userId) {
      return db.prepare(`${SHAPE} WHERE user_id = ? ORDER BY created_at ASC`).all(userId);
    },
    findById(id, userId) {
      return db.prepare(`${SHAPE} WHERE id = ? AND user_id = ?`).get(id, userId) || null;
    },
    create({ id, userId, name, color, weeklyGoalMinutes, createdAt }) {
      db.prepare(
        `INSERT INTO subjects (id, user_id, name, color, weekly_goal_minutes, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(id, userId, name, color, weeklyGoalMinutes, createdAt);
      return this.findById(id, userId);
    },
    update(id, userId, changes) {
      const allowed = ['name', 'color', 'weekly_goal_minutes'];
      const keys = Object.keys(changes).filter((key) => allowed.includes(key));
      if (keys.length === 0) return this.findById(id, userId);
      const columns = keys.map((key) => `${key} = ?`).join(', ');
      db.prepare(`UPDATE subjects SET ${columns} WHERE id = ? AND user_id = ?`).run(
        ...keys.map((key) => changes[key]),
        id,
        userId,
      );
      return this.findById(id, userId);
    },
    remove(id, userId) {
      return db.prepare('DELETE FROM subjects WHERE id = ? AND user_id = ?').run(id, userId)
        .changes > 0;
    },
  };
}

module.exports = { createSubjectRepository };
