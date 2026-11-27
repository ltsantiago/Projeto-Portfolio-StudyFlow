'use strict';

const { errors } = require('../utils/errors');
const { daysBetween, todayISO } = require('../utils/date');

function createReviewService({ reviews, subjects }) {
  return {
    list(userId, { status = 'pending', subjectId = null, today = todayISO() } = {}) {
      if (subjectId && !subjects.findById(subjectId, userId)) throw errors.notFound('Matéria');
      return reviews.list(userId, { status, subjectId }).map((review) => ({
        ...review,
        overdue: review.status === 'pending' && review.dueDate < today,
        daysOverdue: review.status === 'pending' ? Math.max(0, daysBetween(review.dueDate, today)) : 0,
      }));
    },

    complete(userId, id, now = new Date()) {
      const review = reviews.findById(id, userId);
      if (!review) throw errors.notFound('Revisão não encontrada');
      return reviews.complete(id, userId, now.toISOString());
    },
  };
}

module.exports = { createReviewService };
