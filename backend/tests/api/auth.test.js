'use strict';

const { expect } = require('chai');
const { setup, bearer } = require('./helpers/setup');
const { users, newUser } = require('./fixtures/data');

describe('API /api/auth', () => {
  let ctx;

  before(() => {
    ctx = setup();
  });

  it('cadastra, autentica e retorna o usuário atual sem expor a senha', async () => {
    const payload = newUser('auth-1');
    const created = await ctx.request(ctx.app).post('/api/auth/register').send(payload);

    expect(created.status).to.equal(201);
    expect(created.body.data).to.include.keys('token', 'user');
    expect(created.body.data.user.email).to.equal(payload.email);
    expect(created.body.data.user).to.not.have.property('password_hash');
    expect(created.body.data.user).to.not.have.property('passwordHash');

    const me = await ctx.request(ctx.app)
      .get('/api/auth/me')
      .set(bearer(created.body.data.token));
    expect(me.status).to.equal(200);
    expect(me.body.data.email).to.equal(payload.email);

    const login = await ctx.request(ctx.app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });
    expect(login.status).to.equal(200);
    expect(login.body.data.token).to.be.a('string');
  });

  it('rejeita e-mail duplicado (409) e senha incorreta (401)', async () => {
    const duplicated = await ctx.request(ctx.app)
      .post('/api/auth/register')
      .send({ ...newUser('auth-2'), email: users.carla.email });
    expect(duplicated.status).to.equal(409);
    expect(duplicated.body.error.code).to.equal('CONFLICT');

    const wrongPassword = await ctx.request(ctx.app)
      .post('/api/auth/login')
      .send({ email: users.carla.email, password: 'senha-errada' });
    expect(wrongPassword.status).to.equal(401);
    expect(wrongPassword.body.error.code).to.equal('UNAUTHORIZED');
  });

  it('exige token Bearer e retorna erro padronizado para payload inválido', async () => {
    const noToken = await ctx.request(ctx.app).get('/api/auth/me');
    expect(noToken.status).to.equal(401);
    expect(noToken.body.error).to.include.keys('code', 'message');

    const invalid = await ctx.request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'invalido', password: '123' });
    expect(invalid.status).to.equal(400);
    expect(invalid.body.error.code).to.equal('VALIDATION_ERROR');
    expect(invalid.body.error.details).to.have.property('field');
  });
});
