'use strict';

const { expect } = require('chai');
const { setup, bearer, isoDate } = require('./helpers/setup');
const { users, session } = require('./fixtures/data');
const { addDays, todayISO } = require('../../src/utils/date');

describe('API /api/reviews - revisão espaçada', () => {
  let ctx;
  let carlaToken;
  let anaToken;
  let carlaSubject;

  before(async () => {
    ctx = setup();
    carlaToken = await ctx.login(users.carla.email);
    anaToken = await ctx.login(users.ana.email);
    carlaSubject = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[2].id);
  });

  it('já possui revisão com vencimento hoje no seed (teoria há 7 dias)', async () => {
    const response = await ctx.request(ctx.app).get('/api/reviews').set(bearer(carlaToken));
    expect(response.status).to.equal(200);
    const dueToday = response.body.data.filter((review) => review.dueDate === todayISO());
    expect(dueToday.length).to.be.at.least(1);
    expect(dueToday[0].topic).to.equal('Listas encadeadas');
  });

  it('agenda revisão exatamente 7 dias após sessão de teoria e nenhuma para exercícios', async () => {
    const date = isoDate(-1);
    const theory = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(carlaToken))
      .send(session(carlaSubject.id, {
        date,
        durationMinutes: 30,
        topic: 'Grafos direcionados',
        type: 'teoria',
      }));
    expect(theory.status).to.equal(201);
    expect(theory.body.data.review).to.include({
      topic: 'Grafos direcionados',
      dueDate: addDays(date, 7),
      status: 'pending',
    });

    const exercise = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(carlaToken))
      .send(session(carlaSubject.id, {
        date: isoDate(-2),
        durationMinutes: 30,
        topic: 'Listas de exercícios',
        type: 'exercicios',
      }));
    expect(exercise.status).to.equal(201);
    expect(exercise.body.data.review).to.equal(null);
  });

  it('marca revisão como concluída e a remove da listagem de pendentes', async () => {
    const pending = await ctx.request(ctx.app).get('/api/reviews').set(bearer(carlaToken));
    const target = pending.body.data[0];

    const completed = await ctx.request(ctx.app)
      .patch(`/api/reviews/${target.id}/complete`)
      .set(bearer(carlaToken));
    expect(completed.status).to.equal(200);
    expect(completed.body.data.status).to.equal('completed');
    expect(completed.body.data.completedAt).to.be.a('string');

    const after = await ctx.request(ctx.app).get('/api/reviews').set(bearer(carlaToken));
    expect(after.body.data.map((review) => review.id)).to.not.include(target.id);

    const all = await ctx.request(ctx.app).get('/api/reviews?status=all').set(bearer(carlaToken));
    expect(all.body.data.map((review) => review.id)).to.include(target.id);
  });

  it('impede que outro usuário conclua a revisão', async () => {
    const pending = await ctx.request(ctx.app).get('/api/reviews').set(bearer(carlaToken));
    const foreign = await ctx.request(ctx.app)
      .patch(`/api/reviews/${pending.body.data[0].id}/complete`)
      .set(bearer(anaToken));
    expect(foreign.status).to.equal(404);
    expect(foreign.body.error.code).to.equal('NOT_FOUND');
  });
});
