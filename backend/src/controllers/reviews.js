'use strict';

function createReviewController({ reviews }) {
  return {
    list(req, res) {
      res.json({ data: reviews.list(req.user.id, req.validated) });
    },
    complete(req, res) {
      res.json({ data: reviews.complete(req.user.id, req.params.id) });
    },
  };
}

module.exports = { createReviewController };
