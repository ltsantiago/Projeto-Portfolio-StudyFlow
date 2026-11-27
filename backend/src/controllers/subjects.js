'use strict';

function createSubjectController({ subjects }) {
  return {
    list(req, res) {
      res.json({ data: subjects.list(req.user.id) });
    },
    get(req, res) {
      res.json({ data: subjects.get(req.user.id, req.params.id) });
    },
    create(req, res) {
      res.status(201).json({ data: subjects.create(req.user.id, req.validated) });
    },
    update(req, res) {
      res.json({ data: subjects.update(req.user.id, req.params.id, req.validated) });
    },
    remove(req, res) {
      subjects.remove(req.user.id, req.params.id);
      res.status(204).send();
    },
  };
}

module.exports = { createSubjectController };
