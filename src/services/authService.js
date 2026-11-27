const fs = require("node:fs/promises");
const path = require("node:path");
const repository = require("../models/Usuario");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const relativePath = process.env.USUARIOS_PATH || "resources/Usuarios.json";
const usuariosPath = path.resolve(process.cwd(), relativePath);

const inicializarDesdeArchivo = async () => {
  const contenido = await fs.readFile(usuariosPath, "utf8");
  const json_usuarios = JSON.parse(contenido);

  return repository.reemplazarUsuarios(json_usuarios);
};

// @ts-check

/**
 * @typedef {"ADMIN" | "EDITOR" | "SERVICE_CLIENT" | "VIEWER"} UserRole
 */

/**
 * @typedef {Object} AuthUserDto
 * @property {string} id
 * @property {string} username
 * @property {string} email
 * @property {string} fullName
 * @property {UserRole} role
 * @property {string[]} permissions
 */

/**
 * @typedef {Object} LoginResponse
 * @property {"Bearer"} tokenType
 * @property {string} accessToken
 * @property {string} refreshToken
 * @property {number} expiresIn
 * @property {number} refreshExpiresIn
 * @property {boolean} requiresPasswordChange
 * @property {AuthUserDto} user
 */

/**
 * Autentica al usuario y construye la respuesta estructurada de sesión.
 * @param {string} username
 * @param {string} password
 * @returns {Promise<LoginResponse>}
 */
async function login(username, password) {
  const usuario_db = await repository.validarUsuario(username, password);

  if (!usuario_db) {
    return null;
  }

  const SECRET = process.env.JWT_SECRET || "clave_secreta_temporal_dev";
  const ACCESS_EXPIRES_IN = Number(process.env.ACCESS_EXPIRES_IN) || 900;
  const REFRESH_EXPIRES_IN = Number(process.env.REFRESH_EXPIRES_IN) || 604800;

  const payLoad = {
    sub: usuario_db._id,
    id: usuario_db._id,
    username: usuario_db.username,
    role: usuario_db.role,
    tokenVersion: usuario_db.tokenVersion,
  };

  const accessToken = jwt.sign(payLoad, SECRET, {
    expiresIn: ACCESS_EXPIRES_IN,
  });
  const refreshToken = crypto.randomBytes(40).toString("hex");

  const refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const ahora = new Date();
  const refreshTokenExpiresAt = new Date(
    ahora.getTime() + REFRESH_EXPIRES_IN * 1000,
  ).toISOString();

  await repository.actualizarSesionLogin(usuario_db._id, {
    refreshTokenHash,
    refreshTokenExpiresAt,
    lastLoginAt: ahora.toISOString(),
  });

  console.log(usuario_db);

  /** @type {LoginResponse} */
  const response = {
    tokenType: "Bearer",
    accessToken,
    refreshToken,
    expiresIn: 900,
    refreshExpiresIn: 604800,
    requiresPasswordChange: !usuario_db.passwordChangedAt,
    user: {
      id: usuario_db._id,
      username: usuario_db.username,
      email: usuario_db.email,
      fullName: usuario_db.fullName,
      role: usuario_db.role,
      permissions: usuario_db.permissions,
    },
  };

  return response;
}

module.exports = {
  inicializarDesdeArchivo,
  login,
};
