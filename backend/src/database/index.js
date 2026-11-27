'use strict';

const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash   TEXT NOT NULL,
    xp              INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id                  TEXT PRIMARY KEY,
    user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                TEXT NOT NULL,
    color               TEXT NOT NULL,
    weekly_goal_minutes INTEGER NOT NULL,
    created_at          TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS study_sessions (
    id               TEXT PRIMARY KEY,
    user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id       TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    session_date     TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    topic            TEXT NOT NULL,
    study_type       TEXT NOT NULL CHECK (study_type IN ('teoria', 'exercicios', 'revisao')),
    start_time       TEXT,
    xp_earned        INTEGER NOT NULL DEFAULT 0,
    bonus_applied    INTEGER NOT NULL DEFAULT 0,
    created_at       TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id                TEXT PRIMARY KEY,
    user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject_id        TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    source_session_id TEXT REFERENCES study_sessions(id) ON DELETE CASCADE,
    topic             TEXT NOT NULL,
    due_date          TEXT NOT NULL,
    status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
    created_at        TEXT NOT NULL,
    completed_at      TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON study_sessions(user_id, session_date);
  CREATE INDEX IF NOT EXISTS idx_reviews_user_due ON reviews(user_id, due_date, status);
`;

/** Cria um banco SQLite 100% em memória, isolado por instância (útil nos testes). */
function createDatabase() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  return db;
}

function withTransaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { createDatabase, withTransaction };
