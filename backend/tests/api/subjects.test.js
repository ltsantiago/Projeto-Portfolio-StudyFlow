'use strict';

const { expect } = require('chai');
const { setup, bearer } = require('./helpers/setup');
const { users, subject } = require('./fixtures/data');

describe('API /api/subjects - CRUD e isolamento', () => {
  let ctx;
  let anaToken;
  let brunoToken;

  before(async () => {
    ctx = setup();
    [anaToken, brunoToken] = await Promise.all([
      ctx.login(users.ana.email),
      ctx.login(users.bruno.email),
    ]);
  });

  it('cria, lista, atualiza e exclui matéria do próprio usuário', async () => {
    const created = await ctx.request(ctx.app)
      .post('/api/subjects')
      .set(bearer(anaToken))
      .send(subject());
    expect(created.status).to.equal(201);
    const id = created.body.data.id;

    const list = await ctx.request(ctx.app).get('/api/subjects').set(bearer(anaToken));
    expect(list.status).to.equal(200);
    expect(list.body.data.map((item) => item.name)).to.include('Biologia');

    const updated = await ctx.request(ctx.app)
      .put(`/api/subjects/${id}`)
      .set(bearer(anaToken))
      .send({ weeklyGoalMinutes: 240 });
    expect(updated.status).to.equal(200);
    expect(updated.body.data.weeklyGoalMinutes).to.equal(240);

    const removed = await ctx.request(ctx.app)
      .delete(`/api/subjects/${id}`)
      .set(bearer(anaToken));
    expect(removed.status).to.equal(204);

    const after = await ctx.request(ctx.app).get(`/api/subjects/${id}`).set(bearer(anaToken));
    expect(after.status).to.equal(404);
  });

  it('impede que outro usuário visualize, edite ou exclua a matéria', async () => {
    const brunoSubject = ctx.seed.subjects.find((item) => item.userId === ctx.seed.users[1].id);

    const list = await ctx.request(ctx.app).get('/api/subjects').set(bearer(anaToken));
    expect(list.body.data.map((item) => item.id)).to.not.include(brunoSubject.id);

    for (const response of await Promise.all([
      ctx.request(ctx.app).get(`/api/subjects/${brunoSubject.id}`).set(bearer(anaToken)),
      ctx.request(ctx.app)
        .put(`/api/subjects/${brunoSubject.id}`)
        .set(bearer(anaToken))
        .send({ name: 'Sequestrada' }),
      ctx.request(ctx.app).delete(`/api/subjects/${brunoSubject.id}`).set(bearer(anaToken)),
    ])) {
      expect(response.status).to.equal(404);
      expect(response.body.error.code).to.equal('NOT_FOUND');
    }

    const stillThere = await ctx.request(ctx.app)
      .get(`/api/subjects/${brunoSubject.id}`)
      .set(bearer(brunoToken));
    expect(stillThere.status).to.equal(200);
  });

  it('valida nome, cor hexadecimal e meta semanal', async () => {
    const badColor = await ctx.request(ctx.app)
      .post('/api/subjects')
      .set(bearer(anaToken))
      .send(subject({ color: 'azul' }));
    expect(badColor.status).to.equal(400);

    const badGoal = await ctx.request(ctx.app)
      .post('/api/subjects')
      .set(bearer(anaToken))
      .send(subject({ weeklyGoalMinutes: 0 }));
    expect(badGoal.status).to.equal(400);
    expect(badGoal.body.error.details).to.have.property('field', 'weeklyGoalMinutes');
  });
});
