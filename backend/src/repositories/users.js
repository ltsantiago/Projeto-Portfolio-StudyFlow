'use strict';

function createUserRepository(db) {
  return {
    findByEmail(email) {
      return db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) || null;
    },
    findById(id) {
      return db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
    },
    create({ id, name, email, passwordHash, createdAt }) {
      db.prepare(
        'INSERT INTO users (id, name, email, password_hash, xp, created_at) VALUES (?, ?, ?, ?, 0, ?)',
      ).run(id, name, email.toLowerCase(), passwordHash, createdAt);
      return this.findById(id);
    },
    addXp(id, amount) {
      db.prepare('UPDATE users SET xp = MAX(0, xp + ?) WHERE id = ?').run(amount, id);
      return this.findById(id);
    },
    toPublic(user) {
      if (!user) return null;
      const { id, name, email, xp, created_at: createdAt } = user;
      return { id, name, email, xp, level: Math.floor(xp / 500) + 1, createdAt };
    },
  };
}

module.exports = { createUserRepository };
