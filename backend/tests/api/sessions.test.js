'use strict';

const { expect } = require('chai');
const { setup, bearer, isoDate } = require('./helpers/setup');
const { users, subject, session } = require('./fixtures/data');

describe('API /api/sessions - limites, datas e sobreposição', () => {
  let ctx;
  let token;
  let subjectId;

  before(async () => {
    ctx = setup();
    token = await ctx.login(users.ana.email);
    const created = await ctx.request(ctx.app)
      .post('/api/subjects')
      .set(bearer(token))
      .send(subject());
    subjectId = created.body.data.id;
  });

  it('rejeita sessão única acima de 720 minutos com erro de regra de negócio', async () => {
    const response = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { durationMinutes: 721 }));
    expect(response.status).to.equal(422);
    expect(response.body.error.code).to.equal('BUSINESS_RULE');
    expect(response.body.error.message).to.match(/720 minutos/);
  });

  it('rejeita data futura', async () => {
    const response = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(1) }));
    expect(response.status).to.equal(422);
    expect(response.body.error.details).to.have.property('today');
  });

  it('impede que o total diário ultrapasse 12 horas', async () => {
    const first = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(-10), durationMinutes: 700, topic: 'Sessão longa' }));
    expect(first.status).to.equal(201);

    const second = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(-10), durationMinutes: 30, topic: 'Complemento' }));
    expect(second.status).to.equal(422);
    expect(second.body.error.details).to.have.property('dailyMinutes', 700);
  });

  it('detecta sobreposição de horários no mesmo dia', async () => {
    const first = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(-8), startTime: '14:00', durationMinutes: 90, topic: 'Primeira' }));
    expect(first.status).to.equal(201);

    const overlapping = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(-8), startTime: '14:30', durationMinutes: 60, topic: 'Sobrepõe' }));
    expect(overlapping.status).to.equal(409);
    expect(overlapping.body.error.code).to.equal('CONFLICT');

    const free = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(-8), startTime: '16:00', durationMinutes: 60, topic: 'Sem sobreposição' }));
    expect(free.status).to.equal(201);
  });

  it('retorna 404 para matéria de outro usuário e permite excluir a própria sessão', async () => {
    const other = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[2].id);
    const foreign = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(other.id, { topic: 'Tentativa de acesso' }));
    expect(foreign.status).to.equal(404);

    const created = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(token))
      .send(session(subjectId, { date: isoDate(-6), topic: 'Sessão para excluir', type: 'revisao' }));
    expect(created.status).to.equal(201);

    const removed = await ctx.request(ctx.app)
      .delete(`/api/sessions/${created.body.data.session.id}`)
      .set(bearer(token));
    expect(removed.status).to.equal(204);

    const after = await ctx.request(ctx.app)
      .get(`/api/sessions/${created.body.data.session.id}`)
      .set(bearer(token));
    expect(after.status).to.equal(404);
  });
});
