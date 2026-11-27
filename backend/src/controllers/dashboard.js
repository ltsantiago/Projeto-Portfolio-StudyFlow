'use strict';

function createDashboardController({ dashboard }) {
  return {
    get(req, res) {
      res.json({ data: dashboard.get(req.user.id, req.validated) });
    },
  };
}

module.exports = { createDashboardController };
