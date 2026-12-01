const Datastore = require("@seald-io/nedb");
const argon2 = require("argon2");

const db = new Datastore({ filename: "./data/usuarios.db", autoload: true });

// Índices únicos a nivel NeDB
db.ensureIndex({ fieldName: "username", unique: true });
db.ensureIndex({ fieldName: "email", unique: true });

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const fechaRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const ipRegex =
  /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$|^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$/;

// Helper pequeño para validar fechas opcionales (null, "" o ISO válido)
function validarFechaOpcional(valor, campo, index) {
  if (valor !== null && valor !== undefined && typeof valor !== "string") {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} debe ser una fecha ISO o null`,
    );
  }
  if (
    typeof valor === "string" &&
    valor.trim() !== "" &&
    !fechaRegex.test(valor)
  ) {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no tiene el formato ISO valido`,
    );
  }
}

async function mapUsuarios(usuarios) {
  const listaUsuarios = Array.isArray(usuarios) ? usuarios : [usuarios];

  if (!Array.isArray(listaUsuarios)) {
    throw new TypeError("Los datos deben ser un arreglo de Usuarios");
  }

  const usernamesVistos = new Set();

  return Promise.all(
    listaUsuarios.map(async (usuario, index) => {
      if (!usuario || typeof usuario !== "object" || Array.isArray(usuario)) {
        throw new TypeError(
          `El usuario en la posicion ${index} no es un objeto valido`,
        );
      }

      // Validacion username (y evitar duplicados dentro del mismo lote)
      if (
        usuario.username === undefined ||
        typeof usuario.username !== "string" ||
        usuario.username.trim() === ""
      ) {
        throw new TypeError(
          `El [username] en la posicion ${index} no es valido o no existe`,
        );
      }
      const usernameNormalizado = usuario.username.trim().toLowerCase();
      if (usernamesVistos.has(usernameNormalizado)) {
        throw new TypeError(
          `El [username] "${usernameNormalizado}" en la posicion ${index} esta duplicado`,
        );
      }
      usernamesVistos.add(usernameNormalizado);

      // Validacion Email
      if (usuario.email === undefined || typeof usuario.email !== "string") {
        throw new TypeError(
          `El [email] en la posicion ${index} no es un objeto valido o no existe`,
        );
      }
      if (!emailRegex.test(usuario.email.trim())) {
        throw new TypeError(
          `El [email] en la posicion ${index} no tiene el formato correcto`,
        );
      }

      // Validacion fullName
      if (
        usuario.fullName === undefined ||
        typeof usuario.fullName !== "string" ||
        usuario.fullName.trim() === ""
      ) {
        throw new TypeError(
          `El [fullName] en la posicion ${index} no es un objeto valido o no existe`,
        );
      }

      // Validacion passwordHash
      if (
        usuario.passwordHash === undefined ||
        typeof usuario.passwordHash !== "string" ||
        usuario.passwordHash.trim() === ""
      ) {
        throw new TypeError(
          `El [passwordHash] en la posicion ${index} no es un objeto valido o no existe`,
        );
      }

      // Validacion passwordChangedAt
      validarFechaOpcional(
        usuario.passwordChangedAt,
        "passwordChangedAt",
        index,
      );

      // Validacion role
      if (
        usuario.role === undefined ||
        typeof usuario.role !== "string" ||
        usuario.role.trim() === ""
      ) {
        throw new TypeError(
          `El [role] en la posicion ${index} no es un objeto valido o no existe`,
        );
      }

      // Validacion permissions
      if (
        !Array.isArray(usuario.permissions) ||
        !usuario.permissions.every(
          (p) => typeof p === "string" && p.trim() !== "",
        )
      ) {
        throw new TypeError(
          `El [permissions] en la posicion ${index} debe ser un arreglo de textos validos`,
        );
      }

      // Validacion isActive
      if (
        usuario.isActive === undefined ||
        typeof usuario.isActive !== "boolean"
      ) {
        throw new TypeError(
          `El [isActive] en la posicion ${index} no es un booleano valido o no existe`,
        );
      }

      // Validacion tokenVersion
      if (!Number.isInteger(usuario.tokenVersion) || usuario.tokenVersion < 1) {
        throw new TypeError(
          `El [tokenVersion] en la posicion ${index} debe ser un numero entero mayor a 0`,
        );
      }

      // Validacion refreshTokenHash (string o null)
      if (
        usuario.refreshTokenHash !== null &&
        usuario.refreshTokenHash !== undefined &&
        typeof usuario.refreshTokenHash !== "string"
      ) {
        throw new TypeError(
          `El [refreshTokenHash] en la posicion ${index} debe ser string o null`,
        );
      }

      // Validacion refreshTokenExpiresAt (fecha ISO o null)
      validarFechaOpcional(
        usuario.refreshTokenExpiresAt,
        "refreshTokenExpiresAt",
        index,
      );

      // Validacion failedLoginAttempts (entero >= 0)
      if (
        !Number.isInteger(usuario.failedLoginAttempts) ||
        usuario.failedLoginAttempts < 0
      ) {
        throw new TypeError(
          `El [failedLoginAttempts] en la posicion ${index} debe ser un entero mayor o igual a 0`,
        );
      }

      // Validacion lockUntil (fecha ISO o null)
      validarFechaOpcional(usuario.lockUntil, "lockUntil", index);

      // Validacion lastLoginAt (fecha ISO o null)
      validarFechaOpcional(usuario.lastLoginAt, "lastLoginAt", index);

      // Validacion lastLoginIp (IP válida o null)
      if (
        usuario.lastLoginIp !== null &&
        usuario.lastLoginIp !== undefined &&
        (typeof usuario.lastLoginIp !== "string" ||
          !ipRegex.test(usuario.lastLoginIp.trim()))
      ) {
        throw new TypeError(
          `El [lastLoginIp] en la posicion ${index} debe ser una IP valida o null`,
        );
      }

      // Validacion createdAt y updatedAt
      validarFechaOpcional(usuario.createdAt, "createdAt", index);
      validarFechaOpcional(usuario.updatedAt, "updatedAt", index);

      // Creacion hash password
      let hash = usuario.passwordHash;
      if (!usuario.passwordHash.startsWith("$argon2")) {
        hash = await argon2.hash(hash, {
          type: argon2.argon2id,
        });
      }

      const ahora = new Date().toISOString();

      // Objeto limpio (whitelist de campos permitidos)
      return {
        username: usernameNormalizado,
        email: usuario.email.trim().toLowerCase(),
        fullName: usuario.fullName.trim(),
        passwordHash: hash,
        passwordChangedAt: usuario.passwordChangedAt || null,
        role: usuario.role.trim().toUpperCase(),
        permissions: usuario.permissions.map((p) => p.trim()),
        isActive: usuario.isActive,
        tokenVersion: usuario.tokenVersion,
        refreshTokenHash: usuario.refreshTokenHash ?? null,
        refreshTokenExpiresAt: usuario.refreshTokenExpiresAt || null,
        failedLoginAttempts: usuario.failedLoginAttempts,
        lockUntil: usuario.lockUntil || null,
        lastLoginAt: usuario.lastLoginAt || null,
        lastLoginIp: usuario.lastLoginIp ? usuario.lastLoginIp.trim() : null,
        createdAt: usuario.createdAt || ahora,
        updatedAt: usuario.updatedAt || ahora,
      };
    }),
  );
}

async function reemplazarUsuarios(usuarios) {
  const usuarios_remplazar = await mapUsuarios(usuarios);

  for (const usuario of usuarios_remplazar) {
    await db.updateAsync({ username: usuario.username }, usuario, {
      upsert: true,
    });
  }

  return usuarios;
}

async function validarUsuario(usuario, password) {
  const usuario_db = await db.findOneAsync({
    username: String(usuario).trim().toLowerCase(),
  });

  if (!usuario_db) {
    return null;
  }

  const passwordValida = await argon2.verify(usuario_db.passwordHash, password);

  if (!passwordValida) {
    return null;
  }

  return usuario_db;
}

async function actualizarSesionLogin(id, datosSesion) {
  const respuesta = await db.updateAsync(
    {_id: id},
    {
      $set: {
        refreshTokenHash: datosSesion.refreshTokenHash,
        refreshTokenExpiresAt: datosSesion.refreshTokenExpiresAt,
        failedLoginAttempts: 0,
        lockUntil: null,
        lastLoginAt: datosSesion.lastLoginAt,
        updatedAt: datosSesion.lastLoginAt
      }
    }
  );

  return respuesta.numAffected >= 1 ? true : false;
}

async function consultarSesionLogin(session){
  const usuario = await db.findOneAsync({ _id: session.sub, tokenVersion: session.tokenVersion });
  return usuario;
}

module.exports = {
  mapUsuarios,
  reemplazarUsuarios,
  validarUsuario,
  actualizarSesionLogin,
  consultarSesionLogin
};
