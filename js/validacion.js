const LONGITUD_TEXTO_MIN = 2;
const LONGITUD_TEXTO_MAX = 150;

/** Rango permitido para anioPublicacion. El máximo es el año actual. */
const ANIO_MIN = 1450;
const ANIO_MAX = new Date().getFullYear();

/** Categorías permitidas. Agrega o quita elementos según tu catálogo. */
const CATEGORIAS_VALIDAS = [
  'Ficción',
  'No ficción',
  'Ciencia',
  'Historia',
  'Tecnología',
  'Biografía',
  'Fantasía',
  'Infantil',
  'Arte',
  'Educación'
];

/** Patrones de formato. */
const PATRON_CODIGO = /^LIB\d{3}$/; // Ej.: LIB001
const PATRON_ISBN = /^\d{13}$/;     // Exactamente 13 dígitos (sin dígito verificador)

/** Texto que se muestra cuando el libro no tiene un id utilizable. */
const ID_NO_DISPONIBLE = 'Sin ID';

/* ========================================================================== */
/* FUNCIONES AUXILIARES                                                       */
/* ========================================================================== */

/** true si el valor es null o undefined (propiedad ausente o vacía). */
const esNuloOIndefinido = (valor) => valor === null || valor === undefined;

/** true si el valor es un objeto "plano" utilizable como libro (no null, no arreglo). */
const esObjetoLibro = (valor) =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Número entero real (rechaza strings numéricos como "5", NaN e Infinity). */
const esEntero = (valor) => Number.isInteger(valor);

/** Devuelve el id si es válido (entero > 0); de lo contrario, 'Sin ID'. */
const obtenerIdVisible = (libro) =>
  esEntero(libro.id) && libro.id > 0 ? libro.id : ID_NO_DISPONIBLE;

/**
 * Crea un mapa valor → [índices donde aparece], solo con los valores
 * que cumplen el predicado `esCandidato` (para no reportar duplicados
 * de valores que ya son inválidos por formato).
 */
function indexarOcurrencias(lista, campo, esCandidato) {
  const mapa = new Map();
  lista.forEach((libro, indice) => {
    if (!esObjetoLibro(libro)) return;
    const valor = libro[campo];
    if (!esCandidato(valor)) return;
    if (!mapa.has(valor)) mapa.set(valor, []);
    mapa.get(valor).push(indice);
  });
  return mapa;
}

/** Formatea una lista de índices para mensajes: [0, 3] → "0 y 3". */
function formatearIndices(indices) {
  if (indices.length <= 1) return indices.join('');
  return `${indices.slice(0, -1).join(', ')} y ${indices[indices.length - 1]}`;
}

/* ========================================================================== */
/* FUNCIÓN PRINCIPAL                                                          */
/* ========================================================================== */

/**
 * Valida un arreglo de libros.
 *
 * @param {Array<Object>} lista - Dataset de libros.
 * @returns {Array<{indice:number, id:(number|string), campo:string, mensaje:string}>}
 *          Arreglo de errores (vacío si todo es válido).
 *
 * Casos borde:
 *  - Si `lista` no es un arreglo → un único error con indice -1 y campo 'lista'.
 *  - Si `lista` está vacía → devuelve [] (no hay nada que validar).
 *  - Si un elemento no es un objeto (null, número, arreglo...) → error con campo 'registro'.
 */
function validarLibros(lista) {
  const errores = [];

  // --- Caso borde: la entrada no es un arreglo ---------------------------
  if (!Array.isArray(lista)) {
    errores.push({
      indice: -1,
      id: ID_NO_DISPONIBLE,
      campo: 'lista',
      mensaje: 'El dataset debe ser un arreglo de libros.'
    });
    return errores;
  }

  // --- Caso borde: arreglo vacío -----------------------------------------
  if (lista.length === 0) return errores;

  /** Registra un error de forma uniforme. */
  const reportar = (indice, libro, campo, mensaje) => {
    errores.push({ indice, id: obtenerIdVisible(libro), campo, mensaje });
  };

  // --- Pre-cálculo de ocurrencias para detectar duplicados ---------------
  const ocurrenciasId = indexarOcurrencias(
    lista, 'id', (v) => esEntero(v) && v > 0
  );
  const ocurrenciasCodigo = indexarOcurrencias(
    lista, 'codigo', (v) => typeof v === 'string' && PATRON_CODIGO.test(v)
  );
  const ocurrenciasIsbn = indexarOcurrencias(
    lista, 'isbn', (v) => typeof v === 'string' && PATRON_ISBN.test(v)
  );

  /** Reporta duplicado si el valor aparece en más de un índice. */
  const verificarDuplicado = (mapa, valor, indice, libro, campo, etiqueta) => {
    const indices = mapa.get(valor);
    if (indices && indices.length > 1) {
      const otros = indices.filter((i) => i !== indice);
      reportar(
        indice, libro, campo,
        `El ${etiqueta} "${valor}" está duplicado (también aparece en la posición ${formatearIndices(otros)}).`
      );
    }
  };

  // --- Validación de cada libro ------------------------------------------
  lista.forEach((libro, indice) => {
    // Elemento que no es un objeto válido
    if (!esObjetoLibro(libro)) {
      errores.push({
        indice,
        id: ID_NO_DISPONIBLE,
        campo: 'registro',
        mensaje: 'El elemento no es un objeto de libro válido.'
      });
      return;
    }

    // 1. id: entero > 0 y único
    if (esNuloOIndefinido(libro.id)) {
      reportar(indice, libro, 'id', 'El id es obligatorio.');
    } else if (!esEntero(libro.id) || libro.id <= 0) {
      reportar(indice, libro, 'id', 'El id debe ser un número entero mayor que cero.');
    } else {
      verificarDuplicado(ocurrenciasId, libro.id, indice, libro, 'id', 'id');
    }

    // 2. codigo: patrón LIB + 3 dígitos y único
    if (esNuloOIndefinido(libro.codigo)) {
      reportar(indice, libro, 'codigo', 'El código es obligatorio.');
    } else if (typeof libro.codigo !== 'string' || !PATRON_CODIGO.test(libro.codigo)) {
      reportar(indice, libro, 'codigo', 'El código debe tener el formato "LIB" seguido de tres dígitos (ej.: LIB001).');
    } else {
      verificarDuplicado(ocurrenciasCodigo, libro.codigo, indice, libro, 'codigo', 'código');
    }

    // 3. titulo, autor, editorial: texto no vacío y con longitud permitida
    ['titulo', 'autor', 'editorial'].forEach((campo) => {
      const valor = libro[campo];
      if (esNuloOIndefinido(valor)) {
        reportar(indice, libro, campo, `El campo ${campo} es obligatorio.`);
        return;
      }
      if (typeof valor !== 'string') {
        reportar(indice, libro, campo, `El campo ${campo} debe ser una cadena de texto.`);
        return;
      }
      const longitud = valor.trim().length;
      if (longitud === 0) {
        reportar(indice, libro, campo, `El campo ${campo} no puede estar vacío ni contener solo espacios.`);
      } else if (longitud < LONGITUD_TEXTO_MIN || longitud > LONGITUD_TEXTO_MAX) {
        reportar(
          indice, libro, campo,
          `El campo ${campo} debe tener entre ${LONGITUD_TEXTO_MIN} y ${LONGITUD_TEXTO_MAX} caracteres (actual: ${longitud}).`
        );
      }
    });

    // 4. categoria: dentro de la lista predefinida
    if (esNuloOIndefinido(libro.categoria)) {
      reportar(indice, libro, 'categoria', 'La categoría es obligatoria.');
    } else if (!CATEGORIAS_VALIDAS.includes(libro.categoria)) {
      reportar(
        indice, libro, 'categoria',
        `La categoría "${libro.categoria}" no es válida. Opciones: ${CATEGORIAS_VALIDAS.join(', ')}.`
      );
    }

    // 5. precio: entero positivo
    if (esNuloOIndefinido(libro.precio)) {
      reportar(indice, libro, 'precio', 'El precio es obligatorio.');
    } else if (!esEntero(libro.precio) || libro.precio <= 0) {
      reportar(indice, libro, 'precio', 'El precio debe ser un número entero positivo (mayor que cero).');
    }

    // 6. stock y stockMinimo: enteros >= 0
    ['stock', 'stockMinimo'].forEach((campo) => {
      const valor = libro[campo];
      if (esNuloOIndefinido(valor)) {
        reportar(indice, libro, campo, `El campo ${campo} es obligatorio.`);
      } else if (!esEntero(valor) || valor < 0) {
        reportar(indice, libro, campo, `El campo ${campo} debe ser un número entero mayor o igual a cero.`);
      }
    });

    // 7. isbn: 13 dígitos (como texto) y único
    if (esNuloOIndefinido(libro.isbn)) {
      reportar(indice, libro, 'isbn', 'El ISBN es obligatorio.');
    } else if (typeof libro.isbn !== 'string' || !PATRON_ISBN.test(libro.isbn)) {
      reportar(indice, libro, 'isbn', 'El ISBN debe ser una cadena de exactamente 13 dígitos numéricos.');
    } else {
      verificarDuplicado(ocurrenciasIsbn, libro.isbn, indice, libro, 'isbn', 'ISBN');
    }

    // 8. anioPublicacion: entero dentro del rango configurado
    if (esNuloOIndefinido(libro.anioPublicacion)) {
      reportar(indice, libro, 'anioPublicacion', 'El año de publicación es obligatorio.');
    } else if (!esEntero(libro.anioPublicacion)) {
      reportar(indice, libro, 'anioPublicacion', 'El año de publicación debe ser un número entero.');
    } else if (libro.anioPublicacion < ANIO_MIN || libro.anioPublicacion > ANIO_MAX) {
      reportar(
        indice, libro, 'anioPublicacion',
        `El año de publicación debe estar entre ${ANIO_MIN} y ${ANIO_MAX} (actual: ${libro.anioPublicacion}).`
      );
    }

    // 9. activo: estrictamente booleano
    if (esNuloOIndefinido(libro.activo)) {
      reportar(indice, libro, 'activo', 'El campo activo es obligatorio.');
    } else if (typeof libro.activo !== 'boolean') {
      reportar(indice, libro, 'activo', 'El campo activo debe ser estrictamente true o false.');
    }
  });

  return errores;
}


if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validarLibros, CATEGORIAS_VALIDAS };
}


