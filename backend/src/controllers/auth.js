'use strict';

function createAuthController({ auth }) {
  return {
    register(req, res) {
      res.status(201).json({ data: auth.register(req.validated) });
    },
    login(req, res) {
      res.json({ data: auth.login(req.validated) });
    },
    me(req, res) {
      res.json({ data: auth.me(req.user.id) });
    },
  };
}

module.exports = { createAuthController };
