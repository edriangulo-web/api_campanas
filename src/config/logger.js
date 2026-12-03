const { createLogger, format, transports } = require("winston");
const DailyRotateFile = require("winston-daily-rotate-file");
const path = require("node:path");
const fs = require("node:fs");

const logDir = path.join(__dirname, "..", "..", "logs");

// Asegura que la carpeta logs/ exista físicamente en la raíz
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const dailyRotateFileTransport = new DailyRotateFile({
  filename: path.join(logDir, "api-%DATE%.log"),
  datePattern: "YYYY-MM-DD",
  maxSize: "10m",
  maxFiles: "14d",
  zippedArchive: false,
});

dailyRotateFileTransport.on("error", (err) => {
  console.error("Error escribiendo archivo de log:", err);
});

const logger = createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.errors({ stack: true }),
    format.printf(
      ({ timestamp, level, message, stack }) =>
        `${timestamp} [${level.toUpperCase()}] ${stack || message}`,
    ),
  ),
  transports: [
    new transports.Console({ forceConsole: true }),
    dailyRotateFileTransport,
  ],
});

console.log(
  `Logger configurado. Nivel: ${logger.level}. Ruta física: ${logDir}`,
);

module.exports = logger;
