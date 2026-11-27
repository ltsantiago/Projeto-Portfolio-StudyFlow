'use strict';

const { expect } = require('chai');
const { setup, bearer } = require('./helpers/setup');
const { users } = require('./fixtures/data');
const { firstDayOfMonth } = require('../../src/utils/date');

describe('API /api/dashboard', () => {
  let ctx;
  let carlaToken;

  before(async () => {
    ctx = setup();
    carlaToken = await ctx.login(users.carla.email);
  });

  it('retorna horas, meta semanal, streak, XP e série diária da semana', async () => {
    const response = await ctx.request(ctx.app)
      .get('/api/dashboard?period=week')
      .set(bearer(carlaToken));
    expect(response.status).to.equal(200);
    const data = response.body.data;

    expect(data.period).to.equal('week');
    expect(data.totals.minutes).to.be.greaterThan(0);
    expect(data.goal.weeklyGoalMinutes).to.equal(600);
    expect(data.goal.weeklyProgressPercent).to.be.within(0, 100);
    expect(data.streak).to.be.at.least(5);
    expect(data.xp.total).to.equal(5550);
    expect(data.reviewsDue).to.be.at.least(1);
    expect(data.timeline).to.have.lengthOf(7);
    expect(data.bySubject).to.have.lengthOf(1);
  });

  it('filtra por matéria e alterna o período para mês', async () => {
    const subjectId = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[2].id).id;
    const filtered = await ctx.request(ctx.app)
      .get(`/api/dashboard?period=week&subjectId=${subjectId}`)
      .set(bearer(carlaToken));
    expect(filtered.status).to.equal(200);
    expect(filtered.body.data.bySubject).to.have.lengthOf(1);
    expect(filtered.body.data.bySubject[0].id).to.equal(subjectId);

    const month = await ctx.request(ctx.app)
      .get('/api/dashboard?period=month')
      .set(bearer(carlaToken));
    expect(month.status).to.equal(200);
    expect(month.body.data.range.from).to.equal(firstDayOfMonth(month.body.data.range.to));
    expect(month.body.data.timeline.length).to.be.at.least(28);
    expect(month.body.data.totals.minutes).to.be.at.least(filtered.body.data.totals.minutes);
  });

  it('valida período, isola matéria alheia e exige autenticação', async () => {
    const invalid = await ctx.request(ctx.app)
      .get('/api/dashboard?period=ano')
      .set(bearer(carlaToken));
    expect(invalid.status).to.equal(400);

    const foreignSubject = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[1].id);
    const foreign = await ctx.request(ctx.app)
      .get(`/api/dashboard?subjectId=${foreignSubject.id}`)
      .set(bearer(carlaToken));
    expect(foreign.status).to.equal(404);

    const anonymous = await ctx.request(ctx.app).get('/api/dashboard');
    expect(anonymous.status).to.equal(401);
  });

  it('retorna erro padronizado para rota inexistente', async () => {
    const response = await ctx.request(ctx.app).get('/api/rota-inexistente');
    expect(response.status).to.equal(404);
    expect(response.body.error).to.include.keys('code', 'message', 'details');
    expect(response.body.error.code).to.equal('NOT_FOUND');
  });
});
