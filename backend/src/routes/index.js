'use strict';

const express = require('express');

const auth = (controller, validate, authenticate) => {
  const router = express.Router();
  router.post('/register', validate.validateRegister, controller.register);
  router.post('/login', validate.validateLogin, controller.login);
  router.get('/me', authenticate, controller.me);
  return router;
};

const subjects = (controller, validate, authenticate) => {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', controller.list);
  router.post('/', validate.validateSubject, controller.create);
  router.get('/:id', controller.get);
  router.put('/:id', validate.validateSubjectUpdate, controller.update);
  router.delete('/:id', controller.remove);
  return router;
};

const sessions = (controller, validate, authenticate) => {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', validate.validateSessionQuery, controller.list);
  router.post('/', validate.validateSession, controller.create);
  router.get('/:id', controller.get);
  router.put('/:id', validate.validateSessionUpdate, controller.update);
  router.delete('/:id', controller.remove);
  return router;
};

const reviews = (controller, validate, authenticate) => {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', validate.validateReviewQuery, controller.list);
  router.patch('/:id/complete', controller.complete);
  return router;
};

const dashboard = (controller, validate, authenticate) => {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', validate.validateDashboardQuery, controller.get);
  return router;
};

module.exports = { auth, subjects, sessions, reviews, dashboard };
