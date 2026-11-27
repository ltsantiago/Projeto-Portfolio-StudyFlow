'use strict';

const request = require('supertest');
const { createDatabase } = require('../../../src/database');
const { createApp } = require('../../../src/app');
const { TEST_PASSWORD } = require('../../../src/seed');
const { todayISO, addDays } = require('../../../src/utils/date');

/** Cada suíte recebe um banco SQLite em memória novo, com seed idempotente. */
function setup({ seed = true } = {}) {
  const app = createApp({ db: createDatabase(), seed });
  const login = async (email) => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password: TEST_PASSWORD });
    if (response.status !== 200) throw new Error(`Falha ao autenticar ${email}: ${JSON.stringify(response.body)}`);
    return response.body.data.token;
  };
  return { app, request, login, seed: app.locals.seed };
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const isoDate = (offset = 0) => addDays(todayISO(), offset);

module.exports = { setup, bearer, isoDate, TEST_PASSWORD };
