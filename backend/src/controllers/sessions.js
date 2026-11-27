'use strict';

function createSessionController({ sessions }) {
  return {
    list(req, res) {
      res.json({ data: sessions.list(req.user.id, req.validated) });
    },
    get(req, res) {
      res.json({ data: sessions.get(req.user.id, req.params.id) });
    },
    create(req, res) {
      res.status(201).json({ data: sessions.create(req.user.id, req.validated) });
    },
    update(req, res) {
      res.json({ data: sessions.update(req.user.id, req.params.id, req.validated) });
    },
    remove(req, res) {
      sessions.remove(req.user.id, req.params.id);
      res.status(204).send();
    },
  };
}

module.exports = { createSessionController };
