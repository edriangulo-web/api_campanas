const fs = require("node:fs/promises");
const path = require("node:path");
const repository = require("../models/Usuario");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const relativePath = process.env.USUARIOS_PATH || "resources/Usuarios.json";
const usuariosPath = path.resolve(process.cwd(), relativePath);

const REFRESH_EXPIRES_IN = Number(process.env.REFRESH_EXPIRES_IN) || 604800;
const ACCESS_EXPIRES_IN = Number(process.env.ACCESS_EXPIRES_IN) || 900;
const SECRET = process.env.JWT_SECRET || "clave_secreta_temporal_dev";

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
  const ahora = new Date();

  if (!usuario_db) {
    return null;
  }

  const accessToken = await createToken(usuario_db);
  const { refreshToken, refreshTokenHash, refreshTokenExpiresAt } =
    await createRefreshToken();

  // Guardar solo el hash (nunca el refreshToken en texto plano)
  await repository.actualizarSesionLogin(usuario_db._id, {
    refreshTokenHash,
    refreshTokenExpiresAt,
    lastLoginAt: ahora.toISOString(),
  });

  /** @type {LoginResponse} */
  const response = {
    tokenType: "Bearer",
    accessToken,
    refreshToken,
    expiresIn: ACCESS_EXPIRES_IN,
    refreshExpiresIn: REFRESH_EXPIRES_IN,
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


/**
 * Refresca el token de autenticación.
 * @param {string} token
 * @param {string} incomingRefreshToken
 * @returns {Promise<LoginResponse>}
 */
async function refreshToken(token, incomingRefreshToken) {
  // 1. Verificar firma del token aunque ya esté expirado
  const claims = jwt.verify(token, SECRET, { ignoreExpiration: true });

  const incomingRefreshTokenHash = crypto
    .createHash("sha256")
    .update(incomingRefreshToken)
    .digest("hex");

  const ahora = new Date();
  const usuario = await repository.consultarSesionLogin(claims);

  // 2. Validar existencia del usuario, estado activo y coincidencia de hash
  if (!usuario || !usuario.isActive) {
    throw new Error("Usuario no encontrado o inactivo");
  }

  if (!usuario.refreshTokenHash || usuario.refreshTokenHash !== incomingRefreshTokenHash) {
    throw new Error(
      "Refresh token inválido o no coincide con el almacenado en la base de datos"
    );
  }

  // 3. Validar vigencia del refreshToken
  const fechaVencimientoRefreshToken = new Date(usuario.refreshTokenExpiresAt);
  if (ahora > fechaVencimientoRefreshToken) {
    throw new Error("Refresh token expirado");
  }

  // 4. Rotar tokens
  const tokenRefreshed = await createToken(usuario);
  const {
    refreshToken: newRefreshToken,
    refreshTokenHash: newRefreshTokenHash,
    refreshTokenExpiresAt: newRefreshTokenExpiresAt,
  } = await createRefreshToken();

  await repository.actualizarSesionLogin(usuario._id, {
    refreshTokenHash: newRefreshTokenHash,
    refreshTokenExpiresAt: newRefreshTokenExpiresAt,
    lastLoginAt: ahora.toISOString(),
  });

  /** @type {LoginResponse} */
  const response = {
    tokenType: "Bearer",
    accessToken: tokenRefreshed,
    refreshToken: newRefreshToken,
    expiresIn: ACCESS_EXPIRES_IN,
    refreshExpiresIn: REFRESH_EXPIRES_IN,
    requiresPasswordChange: !usuario.passwordChangedAt,
    user: {
      id: usuario._id,
      username: usuario.username,
      email: usuario.email,
      fullName: usuario.fullName,
      role: usuario.role,
      permissions: usuario.permissions,
    },
  };

  return response;
}


/**
 * Regenera un nuevo refresh token y su hash correspondiente.
 * @returns {Promise<{ refreshToken: string, refreshTokenHash: string, refreshTokenExpiresAt: string }>}
 */
async function createRefreshToken() {
  const refreshToken = crypto.randomBytes(40).toString("hex");
  const ahora = new Date();

  const refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const refreshTokenExpiresAt = new Date(
    ahora.getTime() + REFRESH_EXPIRES_IN * 1000,
  ).toISOString();

  return { refreshToken, refreshTokenHash, refreshTokenExpiresAt };
}


/**
 * Crea un token de acceso JWT para el usuario autenticado.
 * @param {Object} usuario_db
 * @param {string} usuario_db._id
 * @returns {Promise<{ accessToken: string }>}
 */
async function createToken(usuario_db) {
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

  return accessToken;
}

module.exports = {
  inicializarDesdeArchivo,
  login,
  refreshToken,
};
