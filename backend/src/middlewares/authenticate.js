'use strict';

const jwt = require('jsonwebtoken');
const { errors } = require('../utils/errors');

function createAuthenticate({ users, config }) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return next(errors.unauthorized('Token de acesso ausente. Envie Authorization: Bearer <token>.'));
    }
    try {
      const payload = jwt.verify(token, config.jwtSecret);
      const user = users.findById(payload.sub);
      if (!user) return next(errors.unauthorized('Usuário da sessão não existe mais.'));
      req.user = { id: user.id, name: user.name, email: user.email };
      return next();
    } catch (error) {
      return next(errors.unauthorized('Token inválido ou expirado.'));
    }
  };
}

module.exports = { createAuthenticate };
