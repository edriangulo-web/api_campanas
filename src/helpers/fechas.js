
const fechaRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

/**
 * Helper pequeño para validar fechas opcionales (null, "" o ISO válido)
 * @param {String} valor  - Valor en el arreglo
 * @param {String} campo - Nombre del campo en el arreglo
 * @param {Number} index - Posicion en el arreglo
 */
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



module.exports = {
    validarFechaOpcional
};