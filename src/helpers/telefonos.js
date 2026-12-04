const phoneNumberLadaRegex = /^\+?(52\d{10}|1\d{10})$/;
const phoneNumberRegex = /^\d{10}$/;

/**
 * Helper pequeño para validar numeros telefonicos sin lada
 * @param {String} valor  - Valor en el arreglo
 * @param {String} campo - Nombre del campo en el arreglo
 * @param {Number} index - Posicion en el arreglo
 */
function validarNumeroTelefonico(valor, campo, index) {
  if (typeof valor !== "string" || valor.trim()) {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no es un texto valido o no existe`,
    );
  }

  if (!phoneNumberRegex.test(valor)) {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no es un telefono valido`,
    );
  }
}

/**
 * Helper pequeño para validar numeros telefonicos con lada
 * @param {String} valor  - Valor en el arreglo
 * @param {String} campo - Nombre del campo en el arreglo
 * @param {Number} index - Posicion en el arreglo
 */
function validarNumeroTelefonicoConLada(valor, campo, index) {
  if (typeof valor !== "string" || valor.trim()) {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no es un texto valido o no existe`,
    );
  }

  if (!phoneNumberLadaRegex.test(valor)) {
    throw new TypeError(
      `El [${campo}] en la posicion ${index} no es un telefono valido`,
    );
  }
}

module.exports = {
  validarNumeroTelefonico,
  validarNumeroTelefonicoConLada,
};
