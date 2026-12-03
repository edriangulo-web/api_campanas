const logger = require("../config/logger");

const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const user = req.user?.username || "anonimo";
    const message = `${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms) - Usuario: ${user}`;

    if (res.statusCode >= 500) {
      logger.error(`[Error]: ${message}`);
    } else if (res.statusCode >= 400) {
      logger.warn(`[Warn]: ${message}`);
    } else {
      logger.info(`[Info]: ${message}`);
    }
  });
  next();
};

module.exports = requestLogger;
