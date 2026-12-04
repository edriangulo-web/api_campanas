
const codigoReferidoRegex = /^[a-zA-Z0-9]{10}$/;

/**
 * Valida que un código de referenciación sea alfanumérico de exactamente 10 caracteres.
 * @param {unknown} valor - Valor en el arreglo
 * @param {string} campo - Nombre del campo en el arreglo
 * @param {number} index - Posición en el arreglo
 * @returns {string} Código validado y sin espacios laterales
 */
function validarCodigoReferido(valor, campo, index) {
  if (typeof valor !== "string" || valor.trim() === "") {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no es un texto valido o no existe`,
    );
  }

  const codigoLimpio = valor.trim();

  if (!codigoReferidoRegex.test(codigoLimpio)) {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no tiene el formato correcto (10 caracteres alfanumericos)`,
    );
  }

  return codigoLimpio;
}

module.exports = {
  validarCodigoReferido,
};