'use strict';

const config = require('./config');
const { createApp } = require('./app');

const app = createApp();

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`StudyFlow API rodando em http://localhost:${config.port}`);
  // eslint-disable-next-line no-console
  console.log(`Swagger UI em http://localhost:${config.port}/api-docs`);
});
