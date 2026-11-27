'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { errors } = require('../utils/errors');

function createAuthService({ users, config }) {
  function sign(user) {
    const token = jwt.sign({ sub: user.id }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });
    return { user: users.toPublic(user), token };
  }

  return {
    register({ name, email, password }) {
      if (users.findByEmail(email)) {
        throw errors.conflict('Já existe um usuário cadastrado com este e-mail');
      }
      const user = users.create({
        id: crypto.randomUUID(),
        name,
        email,
        passwordHash: bcrypt.hashSync(password, 10),
        createdAt: new Date().toISOString(),
      });
      return sign(user);
    },

    login({ email, password }) {
      const user = users.findByEmail(email);
      if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        throw errors.unauthorized('E-mail ou senha incorretos');
      }
      return sign(user);
    },

    me(userId) {
      const user = users.findById(userId);
      if (!user) throw errors.unauthorized('Sessão expirada. Entre novamente.');
      return users.toPublic(user);
    },
  };
}

module.exports = { createAuthService };
