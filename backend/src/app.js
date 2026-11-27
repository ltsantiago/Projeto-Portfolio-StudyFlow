'use strict';

const path = require('node:path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

const config = require('./config');
const { createDatabase } = require('./database');
const { errorHandler, notFoundHandler } = require('./utils/errors');

const { createUserRepository } = require('./repositories/users');
const { createSubjectRepository } = require('./repositories/subjects');
const { createSessionRepository } = require('./repositories/sessions');
const { createReviewRepository } = require('./repositories/reviews');

const { createAuthService } = require('./services/auth');
const { createSubjectService } = require('./services/subjects');
const { createSessionService } = require('./services/sessions');
const { createReviewService } = require('./services/reviews');
const { createDashboardService } = require('./services/dashboard');

const { createAuthController } = require('./controllers/auth');
const { createSubjectController } = require('./controllers/subjects');
const { createSessionController } = require('./controllers/sessions');
const { createReviewController } = require('./controllers/reviews');
const { createDashboardController } = require('./controllers/dashboard');

const { createAuthenticate } = require('./middlewares/authenticate');
const validate = require('./middlewares/validate');
const { seedDatabase } = require('./seed');
const routes = require('./routes');

function createApp({ db = createDatabase(), seed = true, appConfig = config } = {}) {
  const repositories = {
    users: createUserRepository(db),
    subjects: createSubjectRepository(db),
    sessions: createSessionRepository(db),
    reviews: createReviewRepository(db),
  };
  const services = {
    auth: createAuthService({ users: repositories.users, config: appConfig }),
    subjects: createSubjectService(repositories),
    sessions: createSessionService({ db, ...repositories }),
    reviews: createReviewService(repositories),
    dashboard: createDashboardService(repositories),
  };
  const controllers = {
    auth: createAuthController(services),
    subjects: createSubjectController(services),
    sessions: createSessionController(services),
    reviews: createReviewController(services),
    dashboard: createDashboardController(services),
  };
  const authenticate = createAuthenticate({ users: repositories.users, config: appConfig });
  const seedResult = seed ? seedDatabase(services) : null;

  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: appConfig.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: 'sqlite-memory', seeded: Boolean(seedResult), timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', routes.auth(controllers.auth, validate, authenticate));
  app.use('/api/subjects', routes.subjects(controllers.subjects, validate, authenticate));
  app.use('/api/sessions', routes.sessions(controllers.sessions, validate, authenticate));
  app.use('/api/reviews', routes.reviews(controllers.reviews, validate, authenticate));
  app.use('/api/dashboard', routes.dashboard(controllers.dashboard, validate, authenticate));

  const spec = YAML.load(path.join(__dirname, '..', 'swagger.yaml'));
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(spec, {
      customSiteTitle: 'StudyFlow API Docs',
      swaggerOptions: { persistAuthorization: true, displayRequestDuration: true },
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.seed = seedResult;
  app.locals.repositories = repositories;
  return app;
}

module.exports = { createApp };
