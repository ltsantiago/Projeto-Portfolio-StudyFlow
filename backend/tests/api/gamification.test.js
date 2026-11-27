'use strict';

const { expect } = require('chai');
const { setup, bearer, isoDate } = require('./helpers/setup');
const { users, subject, session } = require('./fixtures/data');

describe('API - gamificação (XP, streak e bônus)', () => {
  let ctx;
  let tokens;

  before(async () => {
    ctx = setup();
    tokens = {
      ana: await ctx.login(users.ana.email),
      carla: await ctx.login(users.carla.email),
    };
  });

  it('seed do usuário avançado contém ofensiva de 7 dias e XP com bônus', async () => {
    const dashboard = await ctx.request(ctx.app)
      .get('/api/dashboard')
      .set(bearer(tokens.carla));
    expect(dashboard.body.data.streak).to.be.at.least(5);
    // 460 XP/minuto bruto + 950 XP de bônus nos 3 dias seguintes ao 5º dia.
    expect(dashboard.body.data.xp.total).to.equal(5550);

    const me = await ctx.request(ctx.app).get('/api/auth/me').set(bearer(tokens.carla));
    expect(me.body.data.xp).to.equal(5550);
  });

  it('concede 10 XP por minuto ao iniciante e +50% ao usuário com streak ativo', async () => {
    const anaSubject = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[0].id);
    const carlaSubject = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[2].id);

    const beginner = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(tokens.ana))
      .send(session(anaSubject.id, { date: isoDate(-9), durationMinutes: 60, topic: 'Álgebra' }));
    expect(beginner.status).to.equal(201);
    expect(beginner.body.data.xpEarned).to.equal(600);
    expect(beginner.body.data.bonusApplied).to.equal(false);

    const advanced = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(tokens.carla))
      .send(session(carlaSubject.id, { date: isoDate(0), durationMinutes: 60, topic: 'Grafos' }));
    expect(advanced.status).to.equal(201);
    expect(advanced.body.data.xpEarned).to.equal(900);
    expect(advanced.body.data.bonusApplied).to.equal(true);

    const me = await ctx.request(ctx.app).get('/api/auth/me').set(bearer(tokens.carla));
    expect(me.body.data.xp).to.equal(6450);
  });

  it('perde o bônus quando a sequência é quebrada', async () => {
    const created = await ctx.request(ctx.app)
      .post('/api/subjects')
      .set(bearer(tokens.ana))
      .send(subject({ name: 'Física', weeklyGoalMinutes: 120 }));
    const subjectId = created.body.data.id;

    for (const offset of [-5, -4, -3, -2]) {
      const response = await ctx.request(ctx.app)
        .post('/api/sessions')
        .set(bearer(tokens.ana))
        .send(session(subjectId, {
          date: isoDate(offset),
          durationMinutes: 30,
          topic: `Sequência dia ${offset}`,
          type: 'revisao',
        }));
      expect(response.status).to.equal(201);
      if (offset === -2) expect(response.body.data.bonusApplied).to.equal(false);
    }

    const afterGap = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(tokens.ana))
      .send(session(subjectId, {
        date: isoDate(0),
        durationMinutes: 30,
        topic: 'Após quebra',
        type: 'revisao',
      }));
    expect(afterGap.status).to.equal(201);
    expect(afterGap.body.data.bonusApplied).to.equal(false);

    const dashboard = await ctx.request(ctx.app).get('/api/dashboard').set(bearer(tokens.ana));
    expect(dashboard.body.data.streak).to.equal(1);
  });

  it('estorna XP quando a sessão é excluída', async () => {
    const anaSubject = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[0].id);
    const before = await ctx.request(ctx.app).get('/api/auth/me').set(bearer(tokens.ana));
    const created = await ctx.request(ctx.app)
      .post('/api/sessions')
      .set(bearer(tokens.ana))
      .send(session(anaSubject.id, {
        date: isoDate(-3),
        durationMinutes: 45,
        topic: 'Sessão temporária',
        type: 'revisao',
      }));
    expect(created.status).to.equal(201);
    expect(created.body.data.xpEarned).to.equal(450);

    const removed = await ctx.request(ctx.app)
      .delete(`/api/sessions/${created.body.data.session.id}`)
      .set(bearer(tokens.ana));
    expect(removed.status).to.equal(204);

    const after = await ctx.request(ctx.app).get('/api/auth/me').set(bearer(tokens.ana));
    expect(after.body.data.xp).to.equal(before.body.data.xp);
  });
});
