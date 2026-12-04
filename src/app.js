/**
 * Punto de configuración principal de la API.
 *
 * Aquí se crea la aplicación de Express, se registran los middlewares globales
 * en el orden requerido y finalmente se montan las rutas públicas del servidor.
 */

// Dependencias principales y módulos propios de la aplicación.
const express = require("express");
const cors = require("cors");
const { globalRateLimiter } = require("./middlewares/rateLimiter");
const securityMiddleware = require("./middlewares/security");
const errorHandler = require("./middlewares/errorHandler");
const menuRoutes = require("./routes/menuRoutes");
const campanaRoutes = require("./routes/campanaRoutes");
const authRoutes = require("./routes/authRoutes");
const noSqlSanitizer = require("./middlewares/noSqlInjection");
const logger = require("./config/logger");
const requestLogger  = require("./middlewares/requestLogger");

// Instancia de Express utilizada por src/server.js.
const app = express();

// Agrega cabeceras HTTP de seguridad antes de procesar las rutas.
app.use(securityMiddleware);

// Lista de orígenes que pueden consumir la API desde el navegador.
// ALLOWED_ORIGINS permite configurar varios dominios separados por comas.
const allowedOrigins = process.env.ALLOWED_ORIGINS ?
  process.env.ALLOWED_ORIGINS.split(",").map((item) => item.trim())
  : ["http://localhost:3000", "http://localhost:5173"];

// Configuración de Cross-Origin Resource Sharing (CORS).
const corsOptions = {
  // Valida si el origen de la petición está permitido.
  origin: (origin, callback) => {
    // Las peticiones sin "origin" corresponden a herramientas como Postman,
    // aplicaciones móviles o clientes como curl.
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      const error = new Error("No autorizado por la política de CORS");
      error.code = "CORS_ORIGIN_DENIED";
      callback(error);
    }
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true, // Habilitar si manejas cookies de sesión o Authorization headers
  optionsSuccessStatus: 200, // Compatibilidad con navegadores antiguos como IE11
};

// Aplica CORS antes de definir y procesar las rutas.
app.use(cors(corsOptions));

// Limita la cantidad de peticiones recibidas por los endpoints bajo /api.
app.use("/api", globalRateLimiter);

// Convierte el cuerpo JSON de una petición en req.body.
app.use(
  express.json({
    limit: "100kb",
    strict: true,
  }),
);

// Convierte formularios enviados con application/x-www-form-urlencoded.
app.use(
  express.urlencoded({
    extended: true,
    limit: "100kb",
  }),
);

// Revisa parámetros y cuerpo de la petición para evitar consultas NoSQL inseguras.
app.use(noSqlSanitizer);

// Registra información de cada petición HTTP y su respuesta.
app.use(requestLogger);

// Monta los controladores de cada grupo de endpoints.
app.use("/api/menu-opciones", menuRoutes);
app.use("/api/campanas", campanaRoutes);
app.use("/api/auth", authRoutes);

// Este middleware se ejecuta solo si ninguna ruta anterior respondió.
// Devuelve un error 404 cuando el endpoint solicitado no existe.
app.use((req, res) => {
  logger.warn(`[404]: ${req.method} ${req.originalUrl} - Endpoint no encontrado`);
  res.status(404).json({ error: "Endpoint no encontrado" });
});

// Procesa los errores que hayan sido enviados por rutas o middlewares anteriores.
// Debe registrarse al final para capturar excepciones de toda la cadena.
app.use(errorHandler);

module.exports = app;
