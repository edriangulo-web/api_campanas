// src/routes/menuRoutes.js
const { Router } = require("express");
const menuController = require("../controllers/menuController");
const { strictRateLimiter } = require("../middlewares/rateLimiter");
const validate = require("../middlewares/validate");
const {
  idParamSchema,
  menuBodySchema,
  crearOpcionMenuSchema,
} = require("../schemas/menuSchema");
const authenticationToken = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");


const router = Router();



// 1. Obtener menú con o sin filtros (?idCategory=...&culture=...&depth=...)
router.get("/", menuController.obtenerMenu);

// 2. Obtener un elemento específico por su ID único de ruta (/api/menu-opciones/34)
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  menuController.obtenerOpcionPorId,
);

router.use(authenticationToken);

// 3. Crear nueva opción de menú
router.post(
  "/",
  authorize("ADMIN"),
  validate(crearOpcionMenuSchema, "body"),
  menuController.crearOpcion,
);

// 4. Inicializar base de datos desde el JSON físico
router.post(
  "/inicializar_bd",
  strictRateLimiter,
  authorize("ADMIN"),
  menuController.inicializarBaseDatos,
);

module.exports = router;
