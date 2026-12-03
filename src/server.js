// # Punto de entrada: escucha en el puerto (listen)
require('dotenv').config();
const logger = require("../src/config/logger");
const app = require('./app');

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  logger.info(`API disponible en http://localhost:${port}`);
});

module.exports = app;