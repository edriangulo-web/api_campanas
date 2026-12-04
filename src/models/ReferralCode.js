const Datastore = require("@seald-io/nedb");
const { validarFechaOpcional } = require("../helpers/fechas");
const { validarCodigoReferido } = require("../helpers/codigos");
const { validarNumeroTelefonico } = require("../helpers/telefonos");

/**
 * Representa un documento de código de referenciación almacenado en NeDB.
 * @typedef {Object} ReferralCode
 * @property {string} [_id] - Identificador interno generado automáticamente por NeDB.
 * @property {string} code - Código único de referido (ej. "NBRo3JYGZi").
 * @property {string} createdAt - Fecha de creación en formato ISO 8601.
 * @property {string} expiresAt - Fecha de expiración en formato ISO 8601.
 * @property {boolean} isActive - Indica si el código está activo.
 * @property {number} redeemedCount - Cantidad de veces que se ha canjeado el código.
 * @property {number | null} maxRedeemCount - Límite máximo de canjes permitidos (null = ilimitado).
 * @property {number} campaignId - Identificador de la campaña en NeDB/Inbenta.
 * @property {string} campaignName - Nombre exacto de la campaña.
 * @property {string} phoneNumber - Teléfono del referente con lada.
 * @property {string} referralUrl - URL completa de enrolamiento con el código incrustado.
 * @property {string} updatedAt - Fecha de última actualización en formato ISO 8601.
 */

/** @type {import('nedb')<ReferralCode>} */
const db = new Datastore({
  filename: "./data/referralcodes.db",
  autoload: true,
});

db.ensureIndex({ fieldName: "code", unique: true });

const fechaRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

/**
 *
 * @param {ReferralCode[]} codes  - Arreglo de codigos rrecuperados de la base de datos
 * @returns
 */
function mapReferralCodes(codes) {
  const codigos = Array.isArray(codes) ? codes : [codes];

  if (!Array.isArray(codigos)) {
    throw new TypeError("Los datos deben ser un arreglo de ReferralCodes");
  }

  const codigosVistos = new Set();

  return codigos.map(async (codigo, index) => {
    if (!codigo || typeof codigo !== "object" || Array.isArray(codigo)) {
      throw new TypeError(
        `El code en la posicion ${index} no es un objeto valido`,
      );
    }

    const codigoNormalizado = validarCodigoReferido(codigo.code, "code", index);

    if (codigosVistos.has(codigoNormalizado)) {
      throw new TypeError(`El [code] en la posicion ${index} ya existe`);
    }

    codigosVistos.add(codigoNormalizado);

    validarFechaOpcional(codigo.createdAt, "createdAt", index);

    validarFechaOpcional(codigo.expiresAt, "expiresAt", index);

    if (codigo.isActive === undefined || typeof codigo.isActive !== "boolean") {
      throw new TypeError(
        `El [isActive] en la posicion ${index} no existe o no es un objeto valido`,
      );
    }

    if (
      codigo.redeemedCount === undefined ||
      typeof codigo.redeemedCount !== "number"
    ) {
      throw new TypeError(
        `El [redeemedCount] en la posicion ${index} no existe o no es un objeto valido`,
      );
    }

    if (
      codigo.maxRedeemCount !== null &&
      (typeof codigo.maxRedeemCount !== "number" ||
        !Number.isFinite(codigo.maxRedeemCount))
    ) {
      throw new TypeError(
        `El [maxRedeemCount] en la posicion ${index} debe ser un numero o null`,
      );
    }

    if (
      codigo.campaignId === undefined ||
      typeof codigo.campaignId !== "number"
    ) {
      throw new TypeError(
        `El [campaignId] en la posicion ${index} no existe o no es un objeto valido`,
      );
    }

    if (
      codigo.campaignName === undefined ||
      typeof codigo.campaignName !== "string"
    ) {
      throw new TypeError(
        `El [campaignName] en la posicion ${index} no existe o no es un objeto valido`,
      );
    }

    validarNumeroTelefonico(codigo.phoneNumber, "phoneNumber", index);
  });
}
