// # Acceso a datos / operaciones directas en la DB (Data Access)

const Datastore = require("@seald-io/nedb");

/** @type {import('nedb')} */
const db = new Datastore({
  filename: "./data/menu-opciones.db",
  autoload: true,
});

async function mapMenuOpciones(opciones) {
  const listaOpciones = Array.isArray(opciones) ? opciones : [opciones];

  if (!Array.isArray(listaOpciones)) {
    throw new TypeError("El JSON debe ser un arreglo de opciones de menú");
  }

  const ids = new Set();
  const categoriasPorId = new Map();
  const childOrder = new Map();

  let id = "";

  for (const [index, opcion] of listaOpciones.entries()) {
    if (!opcion || typeof opcion !== "object" || Array.isArray(opcion)) {
      throw new TypeError(
        `La opción en la posición ${index} no es un objeto válido`,
      );
    }
    if (
      opcion.id === undefined ||
      opcion.id === null ||
      String(opcion.id).length === 0
    ) {
      // TODO : Crear un ID
      const docs = await db.find({}, { _id: 1 });
      const idsNumericos = docs
        .map((doc) => Number(doc._id))
        .filter((num) => !Number.isNaN(num));

      const maxId = idsNumericos.length > 0 ? Math.max(...idsNumericos) : 0 ;

      id = String(maxId + 1); 
    }
    else {
      id = String(opcion.id);
    }

    
    if (
      opcion.culture !== undefined &&
      (typeof opcion.culture !== "string" || opcion.culture.trim().length === 0)
    ) {
      throw new TypeError(`La opción "${id}" tiene una culture inválida`);
    }
    if (opcion.isActive !== undefined && typeof opcion.isActive !== "boolean") {
      throw new TypeError(`La opción "${id}" tiene un isActive inválido`);
    }

    const culture = opcion.culture ?? null;
    const categoryKey = `${id}\0${culture ?? ""}`;
    if (ids.has(categoryKey)) {
      throw new TypeError(`El id "${id}" está duplicado para la misma culture`);
    }
    ids.add(categoryKey);

    if (!categoriasPorId.has(id)) {
      categoriasPorId.set(id, []);
    }
    categoriasPorId.get(id).push(opcion);

    // if (!Array.isArray(opcion.children)) {
    //   throw new TypeError(`La propiedad children de "${id}" debe ser un arreglo`);
    // }
    const children = Array.isArray(opcion.children) ? opcion.children : [];

    children.forEach((childId, order) => {
      const normalizedChildId = String(childId);
      if (!childOrder.has(normalizedChildId)) {
        childOrder.set(normalizedChildId, order);
      }
    });
  }

  const storageIds = new Map();
  const usedStorageIds = new Set();

  for (const [id, categorias] of categoriasPorId) {
    const canonical =
      categorias.find((categoria) => categoria.culture === "es-MX") ??
      categorias[0];
    for (const categoria of categorias) {
      if (categorias.length > 1 && categoria.culture === undefined) {
        throw new TypeError(
          `El id "${id}" está duplicado y requiere una culture para distinguirse`,
        );
      }

      const storageId =
        categoria === canonical ? id : `${id}:${categoria.culture}`;
      if (usedStorageIds.has(storageId)) {
        throw new TypeError(`El id interno "${storageId}" está duplicado`);
      }
      usedStorageIds.add(storageId);
      storageIds.set(categoria, storageId);
    }
  }

  const resolveParentId = (id, culture) => {
    const categorias = categoriasPorId.get(id);
    if (!categorias) {
      return id;
    }

    const parent =
      categorias.find((categoria) => categoria.culture === culture) ??
      categorias[0];
    return storageIds.get(parent);
  };

  return listaOpciones.map((opcion, index) => {
    const id = String(opcion.id);
    const slug = opcion.slug ?? "";
    const depth = Number.isInteger(opcion.depth) ? opcion.depth : 0;
    const numContents = Number.isFinite(opcion.numContents)
      ? opcion.numContents
      : 0;
    const numContentsDescendants = Number.isFinite(
      opcion.numContentsDescendants,
    )
      ? opcion.numContentsDescendants
      : 0;

    if (typeof opcion.name !== "string" || opcion.name.trim().length === 0) {
      throw new TypeError(`La opción "${id}" debe tener un name de tipo texto`);
    }
    if (typeof slug !== "string") {
      throw new TypeError(`La opción "${id}" debe tener un slug de tipo texto`);
    }
    if (depth < 0) {
      throw new TypeError(
        `La opción "${id}" debe tener un depth entero no negativo`,
      );
    }
    if (
      opcion.parent !== "-" &&
      opcion.parent !== null &&
      opcion.parent !== undefined &&
      typeof opcion.parent !== "string" &&
      typeof opcion.parent !== "number"
    ) {
      throw new TypeError(`La opción "${id}" tiene un parent inválido`);
    }

    const documento = {
      _id: storageIds.get(opcion),
      parent:
        opcion.parent === "-" ||
        opcion.parent === undefined ||
        opcion.parent === null
          ? null
          : resolveParentId(String(opcion.parent), opcion.culture),
      depth,
      name: opcion.name.trim(),
      numContents,
      numContentsDescendants,
      slug: slug.trim(),
      order: childOrder.get(id) ?? index,
    };

    if (opcion.culture !== undefined) {
      documento.culture = opcion.culture;
    }
    if (opcion.isActive !== undefined) {
      documento.isActive = opcion.isActive;
    }
    if (opcion.campaign !== undefined) {
      documento.campaign = opcion.campaign;
    }
    if (opcion.actionType !== undefined) {
      documento.actionType = opcion.actionType;
    }
    if (opcion.icon !== undefined) {
      documento.icon = opcion.icon;
    }

    return documento;
  });
}

async function guardarMenuOpciones(opciones) {
  const documentos = await mapMenuOpciones(opciones);
  if (!documentos) {
    return documentos;
  }
  for (const documento of documentos) {
    await db.updateAsync({ _id: documento._id }, documento, { upsert: true });
  }
  return documentos;
}

async function reemplazarMenuOpciones(opciones) {
  const documentos = await mapMenuOpciones(opciones);

  for (const documento of documentos) {
    await db.updateAsync({ _id: documento._id }, documento, { upsert: true });
  }

  const ids = new Set(documentos.map((documento) => documento._id));
  const actuales = await db.findAsync({});
  const idsObsoletos = actuales
    .filter((documento) => !ids.has(documento._id))
    .map((documento) => documento._id);

  if (idsObsoletos.length > 0) {
    await db.removeAsync({ _id: { $in: idsObsoletos } }, { multi: true });
  }

  return documentos;
}

async function buscarMenuOpciones(query = {}) {
  const opciones = await db.findAsync(query);
  return opciones.sort((a, b) => a.depth - b.depth || a.order - b.order);
}

function buscarMenuOpcionPorId(id) {
  return db.findOneAsync({ _id: String(id) });
}

module.exports = {
  mapMenuOpciones,
  guardarMenuOpciones,
  reemplazarMenuOpciones,
  buscarMenuOpciones,
  buscarMenuOpcionPorId,
};
