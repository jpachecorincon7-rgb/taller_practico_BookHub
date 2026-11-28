const formatoCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

/** Devuelve el precio como texto en pesos colombianos. */
function formatearPrecio(valor) {
  return formatoCOP.format(valor);
}

/**
 * Calcula el estado del libro según su stock:
 *  - Agotado:    stock === 0
 *  - Stock bajo: stock > 0 y stock <= stockMinimo
 *  - Disponible: stock > stockMinimo
 */
function calcularEstado(libro) {
  if (libro.stock === 0) {
    return { texto: 'Agotado', clase: 'badge-stock-out' };
  }
  if (libro.stock <= libro.stockMinimo) {
    return { texto: 'Stock bajo', clase: 'badge-stock-low' };
  }
  return { texto: 'Disponible', clase: 'badge-stock-ok' };
}

/* ========================================================================== */
/* CONSTRUCCIÓN DEL DOM                                                       */
/* ========================================================================== */

/**
 * Crea un elemento con clase y texto. Usa textContent (no innerHTML)
 * para que los datos nunca se interpreten como HTML.
 */
function crearElemento(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

/** Agrega una pareja etiqueta/valor (<dt>/<dd>) a una lista de datos. */
function agregarDato(lista, etiqueta, valor) {
  lista.append(crearElemento('dt', '', etiqueta), crearElemento('dd', '', valor));
}

/** Crea el párrafo del precio: "$ 55.000 COP" (con <abbr>, como en index.html). */
function crearPrecio(valor) {
  const parrafo = crearElemento('p', 'catalog-card-price', `${formatearPrecio(valor)} `);
  const abbr = crearElemento('abbr', '', 'COP');
  abbr.title = 'pesos colombianos';
  parrafo.append(abbr);
  return parrafo;
}

/** Crea un botón de acción (Editar / Eliminar) asociado al id del libro. */
function crearBoton(accion, texto, claseBoton, libro) {
  const boton = crearElemento('button', `button ${claseBoton}`, texto);
  boton.type = 'button';
  boton.dataset.accion = accion;
  boton.dataset.id = libro.id;
  boton.setAttribute('aria-label', `${texto} el libro ${libro.titulo}`);
  return boton;
}

/** Construye el <li> con la tarjeta (<article>) de un libro. */
function crearTarjeta(libro) {
  const estado = calcularEstado(libro);
  const idTitulo = `catalogo-libro-${libro.id}`;

  const item = document.createElement('li');
  const tarjeta = crearElemento('article', 'catalog-card');
  tarjeta.setAttribute('aria-labelledby', idTitulo);
  tarjeta.dataset.id = libro.id;

  // Badge de estado (el texto comunica el estado; el color es solo refuerzo)
  tarjeta.append(crearElemento('span', `badge ${estado.clase}`, estado.texto));

  // Título, categoría y año
  const titulo = crearElemento('h3', 'catalog-card-title', libro.titulo);
  titulo.id = idTitulo;
  tarjeta.append(titulo);
  tarjeta.append(
    crearElemento('p', 'catalog-card-meta', `${libro.categoria} · ${libro.anioPublicacion}`)
  );

  // Precio y stock
  tarjeta.append(crearPrecio(libro.precio));
  tarjeta.append(
    crearElemento('p', 'catalog-card-stock', `Stock disponible: ${libro.stock}`)
  );

  // Autor, editorial e ISBN
  const datos = crearElemento('dl', 'catalog-card-details');
  agregarDato(datos, 'Autor', libro.autor);
  agregarDato(datos, 'Editorial', libro.editorial);
  agregarDato(datos, 'ISBN', libro.isbn);
  tarjeta.append(datos);

  // Botones
  const acciones = crearElemento('div', 'catalog-card-actions');
  acciones.append(
    crearBoton('editar', 'Editar', 'button-primary', libro),
    crearBoton('eliminar', 'Eliminar', 'button-danger', libro)
  );
  tarjeta.append(acciones);

  item.append(tarjeta);
  return item;
}

/** Pinta la lista de libros en el contenedor (reemplaza el contenido previo). */
function renderizarCatalogo(lista, contenedor) {
  contenedor.replaceChildren();

  if (lista.length === 0) {
    contenedor.append(
      crearElemento('li', 'catalog-empty', 'No se encontraron libros que coincidan con los filtros aplicados.')
    );
    return;
  }

  const fragmento = document.createDocumentFragment();
  lista.forEach((libro) => fragmento.append(crearTarjeta(libro)));
  contenedor.append(fragmento);
}

/** Muestra cuántos libros se ven y cuántos hay por estado. */
function renderizarResumen(lista, elemento) {
  const conteo = { Disponible: 0, 'Stock bajo': 0, Agotado: 0 };
  lista.forEach((libro) => { conteo[calcularEstado(libro).texto] += 1; });

  elemento.textContent =
    `Mostrando ${lista.length} libro(s) · ` +
    `Disponibles: ${conteo.Disponible} · ` +
    `Stock bajo: ${conteo['Stock bajo']} · ` +
    `Agotados: ${conteo.Agotado}`;
}

/* ========================================================================== */
/* VALIDACIÓN PREVIA AL RENDER                                                */
/* ========================================================================== */

/**
 * Ejecuta validarLibros() y separa los libros válidos de los inválidos.
 * Si hay errores: los imprime en consola y muestra un aviso en la página.
 * Los libros con errores NO se dibujan, para no mostrar datos corruptos.
 */
function obtenerLibrosValidos(lista, avisoEl) {
  const errores = validarLibros(lista);

  if (errores.length === 0) {
    avisoEl.hidden = true;
    return lista;
  }

  console.warn(`BookHub: ${errores.length} error(es) de validación`);
  console.table(errores);

  const indicesInvalidos = new Set(errores.map((e) => e.indice));
  const validos = Array.isArray(lista)
    ? lista.filter((_, indice) => !indicesInvalidos.has(indice))
    : [];

  avisoEl.textContent =
    `Se encontraron ${errores.length} error(es) de validación en los datos. ` +
    `Los libros afectados no se muestran. Revisa la consola para ver el detalle.`;
  avisoEl.hidden = false;
  return validos;
}

/* ========================================================================== */
/* VALIDACIÓN DEL FORMULARIO DE LIBRO (CREAR Y EDITAR)                        */
/* ========================================================================== */

/**
 * Valida los datos introducidos en el formulario de libro.
 * Comprueba obligatoriedad, tipos de datos, rangos, ISBN único y categorías válidas.
 */
function validarFormularioLibro(datos, librosBase, idEdicion = null) {
  const errores = {};
  const anioMax = new Date().getFullYear();

  // 1. Título: obligatorio, 2 a 150 caracteres
  if (!datos.titulo || datos.titulo.trim().length === 0) {
    errores.titulo = 'El título del libro es obligatorio.';
  } else if (datos.titulo.trim().length < 2 || datos.titulo.trim().length > 150) {
    errores.titulo = 'El título debe tener entre 2 y 150 caracteres.';
  }

  // 2. Autor: obligatorio, 2 a 150 caracteres
  if (!datos.autor || datos.autor.trim().length === 0) {
    errores.autor = 'El autor es obligatorio.';
  } else if (datos.autor.trim().length < 2 || datos.autor.trim().length > 150) {
    errores.autor = 'El autor debe tener entre 2 y 150 caracteres.';
  }

  // 3. Editorial: obligatoria, 2 a 150 caracteres
  if (!datos.editorial || datos.editorial.trim().length === 0) {
    errores.editorial = 'La editorial es obligatoria.';
  } else if (datos.editorial.trim().length < 2 || datos.editorial.trim().length > 150) {
    errores.editorial = 'La editorial debe tener entre 2 y 150 caracteres.';
  }

  // 4. Categoría: obligatoria y dentro de las permitidas
  const categoriasValidas = (typeof CATEGORIAS_VALIDAS !== 'undefined')
    ? CATEGORIAS_VALIDAS
    : ['Ficción', 'No ficción', 'Ciencia', 'Historia', 'Tecnología', 'Biografía', 'Fantasía', 'Infantil', 'Arte', 'Educación'];
  if (!datos.categoria) {
    errores.categoria = 'La categoría es obligatoria.';
  } else if (!categoriasValidas.includes(datos.categoria)) {
    errores.categoria = 'Categoría no válida. Debe ser una de las opciones permitidas.';
  }

  // 5. Año de publicación: entero entre 1450 y año actual
  if (datos.anioPublicacion === '' || isNaN(datos.anioPublicacion)) {
    errores.anioPublicacion = 'El año de publicación es obligatorio.';
  } else {
    const anio = Number(datos.anioPublicacion);
    if (!Number.isInteger(anio) || anio < 1450 || anio > anioMax) {
      errores.anioPublicacion = `El año debe ser un número entero entre 1450 y ${anioMax}.`;
    }
  }

  // 6. ISBN: obligatorio, 13 dígitos numéricos y único
  if (!datos.isbn || datos.isbn.trim().length === 0) {
    errores.isbn = 'El ISBN es obligatorio.';
  } else if (!/^\d{13}$/.test(datos.isbn.trim())) {
    errores.isbn = 'El ISBN debe tener exactamente 13 dígitos numéricos.';
  } else {
    const isbnTrim = datos.isbn.trim();
    const duplicado = librosBase.some((l) => l.isbn === isbnTrim && l.id !== idEdicion);
    if (duplicado) {
      errores.isbn = 'Ya existe otro libro registrado con este mismo ISBN.';
    }
  }

  // 7. Precio: entero positivo > 0
  if (datos.precio === '' || isNaN(datos.precio)) {
    errores.precio = 'El precio es obligatorio.';
  } else {
    const precio = Number(datos.precio);
    if (!Number.isInteger(precio) || precio <= 0) {
      errores.precio = 'El precio debe ser un número entero mayor que cero.';
    }
  }

  // 8. Stock disponible: entero >= 0
  if (datos.stock === '' || isNaN(datos.stock)) {
    errores.stock = 'El stock disponible es obligatorio.';
  } else {
    const stock = Number(datos.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      errores.stock = 'El stock debe ser un número entero mayor o igual a cero.';
    }
  }

  // 9. Stock mínimo: entero >= 0
  if (datos.stockMinimo === '' || isNaN(datos.stockMinimo)) {
    errores.stockMinimo = 'El stock mínimo es obligatorio.';
  } else {
    const stockMin = Number(datos.stockMinimo);
    if (!Number.isInteger(stockMin) || stockMin < 0) {
      errores.stockMinimo = 'El stock mínimo debe ser un número entero mayor o igual a cero.';
    }
  }

  // 10. Código interno (opcional; si se proporciona debe ser LIB + 3 dígitos y único)
  if (datos.codigo && datos.codigo.trim().length > 0) {
    const cod = datos.codigo.trim().toUpperCase();
    if (!/^LIB\d{3}$/.test(cod)) {
      errores.codigo = 'El código debe tener el formato LIB seguido de tres dígitos (ej.: LIB001).';
    } else {
      const duplicadoCod = librosBase.some((l) => l.codigo === cod && l.id !== idEdicion);
      if (duplicadoCod) {
        errores.codigo = 'Ya existe otro libro registrado con este mismo código.';
      }
    }
  }

  return errores;
}

/** Limpia las clases y mensajes de error del formulario. */
function limpiarErroresFormulario(form) {
  if (!form) return;
  form.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
    el.classList.remove('is-visible');
  });
  form.querySelectorAll('.form-input').forEach((el) => {
    el.classList.remove('is-invalid');
  });
  const alerta = document.getElementById('alerta-formulario-libro');
  if (alerta) {
    alerta.textContent = '';
    alerta.hidden = true;
  }
}

/** Muestra errores visualmente bajo cada campo y en un banner general. */
function mostrarErroresFormulario(form, errores) {
  limpiarErroresFormulario(form);

  const campos = Object.keys(errores);
  if (campos.length === 0) return;

  const mapaCampos = {
    titulo: 'libro-titulo',
    autor: 'libro-autor',
    editorial: 'libro-editorial',
    categoria: 'libro-categoria',
    anioPublicacion: 'libro-anio',
    isbn: 'libro-isbn',
    precio: 'libro-precio',
    stock: 'libro-stock',
    stockMinimo: 'libro-stock-minimo',
    codigo: 'libro-codigo'
  };

  campos.forEach((campo) => {
    const idInput = mapaCampos[campo];
    if (idInput) {
      const input = document.getElementById(idInput);
      if (input) input.classList.add('is-invalid');
      const errElem = document.getElementById(`error-${idInput}`);
      if (errElem) {
        errElem.textContent = errores[campo];
        errElem.classList.add('is-visible');
      }
    }
  });

  const alerta = document.getElementById('alerta-formulario-libro');
  if (alerta) {
    alerta.textContent = 'Por favor corrige los campos señalados antes de guardar.';
    alerta.hidden = false;
  }

  const primerId = mapaCampos[campos[0]];
  if (primerId) {
    const primerInput = document.getElementById(primerId);
    if (primerInput) primerInput.focus();
  }
}

/** Llena el select de categorías del modal con las categorías oficiales. */
function inicializarCategoriasFormulario() {
  const selectCatModal = document.getElementById('libro-categoria');
  if (!selectCatModal) return;

  const categoriasValidas = (typeof CATEGORIAS_VALIDAS !== 'undefined')
    ? CATEGORIAS_VALIDAS
    : ['Ficción', 'No ficción', 'Ciencia', 'Historia', 'Tecnología', 'Biografía', 'Fantasía', 'Infantil', 'Arte', 'Educación'];

  poblarOpcionesSelect(selectCatModal, categoriasValidas, 'Selecciona una categoría');
}

/* ========================================================================== */
/* FILTRADO Y BÚSQUEDA COMBINABLE                                             */
/* ========================================================================== */

/** Normaliza texto removiendo acentos y pasando a minúsculas para búsquedas flexibles. */
function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Llena un <select> con opciones conservando la opción inicial por defecto. */
function poblarOpcionesSelect(select, valores, etiquetaPorDefecto) {
  if (!select) return;
  select.replaceChildren();

  const opcionDefecto = document.createElement('option');
  opcionDefecto.value = '';
  opcionDefecto.textContent = etiquetaPorDefecto;
  select.append(opcionDefecto);

  valores.forEach((valor) => {
    const opt = document.createElement('option');
    opt.value = valor;
    opt.textContent = valor;
    select.append(opt);
  });
}

/**
 * Filtra una lista de libros combinando simultáneamente todos los criterios activos.
 * No muta la lista original.
 */
function filtrarLibros(lista, criterios) {
  const { termino = '', categoria = '', editorial = '', estado = '' } = criterios;
  const terminoNormalizado = normalizarTexto(termino);

  return lista.filter((libro) => {
    // 1. Búsqueda en tiempo real por título, autor, editorial o ISBN
    if (terminoNormalizado) {
      const coincideTitulo = normalizarTexto(libro.titulo).includes(terminoNormalizado);
      const coincideAutor = normalizarTexto(libro.autor).includes(terminoNormalizado);
      const coincideEditorial = normalizarTexto(libro.editorial).includes(terminoNormalizado);
      const coincideIsbn = normalizarTexto(libro.isbn).includes(terminoNormalizado);

      if (!coincideTitulo && !coincideAutor && !coincideEditorial && !coincideIsbn) {
        return false;
      }
    }

    // 2. Filtro por categoría
    if (categoria && libro.categoria !== categoria) {
      return false;
    }

    // 3. Filtro por editorial
    if (editorial && libro.editorial !== editorial) {
      return false;
    }

    // 4. Filtro por estado de inventario
    if (estado && calcularEstado(libro).texto !== estado) {
      return false;
    }

    return true;
  });
}

/**
 * Conecta los controles de filtrado (input de búsqueda, selects y botón limpiar)
 * para operar siempre sobre el conjunto original de libros válidos.
 * Devuelve funciones para refrescar filtros y selects al crear, editar o eliminar.
 */
function configurarFiltros(librosBase, contenedor, resumen) {
  const inputBusqueda = document.getElementById('filtro-busqueda');
  const selectCategoria = document.getElementById('filtro-categoria');
  const selectEditorial = document.getElementById('filtro-editorial');
  const selectEstado = document.getElementById('filtro-estado');
  const botonLimpiar = document.getElementById('boton-limpiar-filtros');
  const formulario = document.getElementById('formulario-filtros');

  if (!inputBusqueda || !selectCategoria || !selectEditorial || !selectEstado) {
    renderizarCatalogo(librosBase, contenedor);
    renderizarResumen(librosBase, resumen);
    return {
      ejecutarFiltros: () => {
        renderizarCatalogo(librosBase, contenedor);
        renderizarResumen(librosBase, resumen);
      },
      actualizarSelects: () => {}
    };
  }

  function actualizarSelects() {
    const catActual = selectCategoria.value;
    const editActual = selectEditorial.value;

    const categorias = [...new Set(librosBase.map((l) => l.categoria).filter(Boolean))]
      .sort((a, b) => a.localeCompare('es'));
    const editoriales = [...new Set(librosBase.map((l) => l.editorial).filter(Boolean))]
      .sort((a, b) => a.localeCompare('es'));

    poblarOpcionesSelect(selectCategoria, categorias, 'Todas las categorías');
    poblarOpcionesSelect(selectEditorial, editoriales, 'Todas las editoriales');

    if (categorias.includes(catActual)) selectCategoria.value = catActual;
    if (editoriales.includes(editActual)) selectEditorial.value = editActual;
  }

  // Poblar selects inicialmente
  actualizarSelects();

  // Si hay parámetro ?q= en la URL (por ejemplo desde el buscador del encabezado)
  if (typeof window !== 'undefined' && window.location) {
    const qParam = new URLSearchParams(window.location.search).get('q');
    if (qParam) {
      inputBusqueda.value = qParam;
    }
  }

  // Sincronizar con el buscador del encabezado si el usuario escribe en él
  const inputHeader = document.getElementById('campo-busqueda-encabezado');
  if (inputHeader) {
    if (inputBusqueda.value) inputHeader.value = inputBusqueda.value;
    inputHeader.addEventListener('input', () => {
      inputBusqueda.value = inputHeader.value;
      ejecutarFiltros();
    });
    const formHeader = document.getElementById('formulario-busqueda-encabezado');
    if (formHeader) {
      formHeader.addEventListener('submit', (e) => {
        e.preventDefault();
        inputBusqueda.value = inputHeader.value;
        ejecutarFiltros();
      });
    }
  }

  // Aplica los filtros activos sobre el conjunto de libros
  function ejecutarFiltros() {
    const criterios = {
      termino: inputBusqueda.value,
      categoria: selectCategoria.value,
      editorial: selectEditorial.value,
      estado: selectEstado.value
    };

    const resultado = filtrarLibros(librosBase, criterios);
    renderizarCatalogo(resultado, contenedor);
    renderizarResumen(resultado, resumen);
  }

  // Escucha en tiempo real para búsqueda y cambios en selects
  inputBusqueda.addEventListener('input', ejecutarFiltros);
  selectCategoria.addEventListener('change', ejecutarFiltros);
  selectEditorial.addEventListener('change', ejecutarFiltros);
  selectEstado.addEventListener('change', ejecutarFiltros);

  if (formulario) {
    formulario.addEventListener('submit', (e) => {
      e.preventDefault();
      ejecutarFiltros();
    });
  }

  // Limpiar filtros y restablecer el catálogo completo
  if (botonLimpiar) {
    botonLimpiar.addEventListener('click', () => {
      inputBusqueda.value = '';
      if (inputHeader) inputHeader.value = '';
      selectCategoria.value = '';
      selectEditorial.value = '';
      selectEstado.value = '';
      ejecutarFiltros();
      inputBusqueda.focus();
    });
  }

  // Ejecución inicial
  ejecutarFiltros();

  return { ejecutarFiltros, actualizarSelects };
}

/* ========================================================================== */
/* PERSISTENCIA CON LOCALSTORAGE Y CARGA INICIAL                              */
/* ========================================================================== */

const STORAGE_KEY = 'bookhub_libros';

/** Guarda el arreglo de libros actualizado en localStorage. */
function guardarLibrosEnStorage(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  } catch (error) {
    console.error('BookHub: Error al guardar libros en localStorage:', error);
  }
}

/**
 * Carga el conjunto de libros:
 * 1. Consulta si existe información en localStorage y la carga.
 * 2. Si no existe, realiza un fetch() a data/libros.json.
 * 3. Si fetch() falla (por ejemplo, abierto vía file://), recurre a la variable
 *    global `libros` de data/libros.js como respaldo de seguridad.
 * Guarda en localStorage y devuelve los libros validados.
 */
async function cargarLibrosIniciales(avisoEl) {
  // 1. Consultar si existe información guardada en localStorage
  try {
    const datosGuardados = localStorage.getItem(STORAGE_KEY);
    if (datosGuardados) {
      const librosGuardados = JSON.parse(datosGuardados);
      if (Array.isArray(librosGuardados)) {
        return obtenerLibrosValidos(librosGuardados, avisoEl);
      }
    }
  } catch (error) {
    console.warn('BookHub: Error al leer datos previos de localStorage. Se cargará dataset inicial:', error);
  }

  // 2. Si no existe, cargar el dataset inicial data/libros.json mediante fetch()
  try {
    const respuesta = await fetch('data/libros.json');
    if (!respuesta.ok) {
      throw new Error(`Estado HTTP ${respuesta.status} al solicitar data/libros.json`);
    }
    const librosJson = await respuesta.json();
    const librosValidos = obtenerLibrosValidos(librosJson, avisoEl);
    guardarLibrosEnStorage(librosValidos);
    return librosValidos;
  } catch (error) {
    console.warn(
      'BookHub: No se pudo cargar data/libros.json mediante fetch(). ' +
      'Nota técnica: fetch() requiere un servidor local (ej. Live Server). ' +
      'Cargando dataset de respaldo desde data/libros.js:',
      error
    );

    const librosRespaldo = (typeof libros !== 'undefined' && Array.isArray(libros)) ? libros : [];
    const librosValidos = obtenerLibrosValidos(librosRespaldo, avisoEl);
    guardarLibrosEnStorage(librosValidos);
    return librosValidos;
  }
}

/* ========================================================================== */
/* ARRANQUE Y CONTROLADOR CRUD                                                */
/* ========================================================================== */

let instanciaGraficoCatalogo = null;

function actualizarKPIsCatalogo(librosBase) {
  const total = librosBase.length;
  const bajo = librosBase.filter((l) => Number(l.stock) <= Number(l.stockMinimo)).length;
  const valor = librosBase.reduce((sum, l) => sum + (Number(l.precio) * Number(l.stock)), 0);

  const elReg = document.querySelector('[data-kpi="libros-registrados"]');
  if (elReg) elReg.textContent = total;

  const elBajo = document.querySelector('[data-kpi="inventario-bajo"]');
  if (elBajo) elBajo.textContent = bajo;

  const elVal = document.querySelector('[data-kpi="valor-inventario"]');
  if (elVal) elVal.innerHTML = `${formatearPrecio(valor)} <abbr title="pesos colombianos">COP</abbr>`;
}

function actualizarGraficoCatalogo(librosBase) {
  const canvas = document.getElementById('grafico-categorias');
  if (!canvas || typeof Chart === 'undefined') return;

  const conteo = {};
  librosBase.forEach((l) => {
    const c = l.categoria || 'Sin categoría';
    conteo[c] = (conteo[c] || 0) + 1;
  });

  const cats = Object.keys(conteo).sort((a, b) => a.localeCompare('es'));
  const vals = cats.map((c) => conteo[c]);

  if (instanciaGraficoCatalogo) {
    instanciaGraficoCatalogo.data.labels = cats;
    instanciaGraficoCatalogo.data.datasets[0].data = vals;
    instanciaGraficoCatalogo.update();
  } else {
    const ctx = canvas.getContext('2d');
    instanciaGraficoCatalogo = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: cats,
        datasets: [{
          label: 'Cantidad de libros',
          data: vals,
          backgroundColor: '#2F4B3F',
          hoverBackgroundColor: '#B04A24',
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, stepSize: 1 },
            grid: { color: 'rgba(43, 42, 40, 0.08)' }
          },
          x: { grid: { display: false } }
        }
      }
    });
  }
}

async function iniciarCatalogo() {
  const contenedor = document.getElementById('lista-catalogo');
  const resumen = document.getElementById('resumen-catalogo');
  const aviso = document.getElementById('aviso-validacion');

  // Libros cargados con persistencia: localStorage -> fetch('data/libros.json')
  const librosBase = await cargarLibrosIniciales(aviso);

  // Inicializar categorías permitidas en el formulario modal
  inicializarCategoriasFormulario();

  // Controladores de interfaz y filtros
  const { ejecutarFiltros, actualizarSelects } = configurarFiltros(librosBase, contenedor, resumen);

  // Función para refrescar la interfaz y persistir cambios en localStorage
  function recargarVista() {
    guardarLibrosEnStorage(librosBase);
    actualizarKPIsCatalogo(librosBase);
    actualizarGraficoCatalogo(librosBase);
    actualizarSelects();
    ejecutarFiltros();
  }

  // Inicialización de KPIs y gráfico
  actualizarKPIsCatalogo(librosBase);
  actualizarGraficoCatalogo(librosBase);

  // Referencias a elementos del modal
  const modal = document.getElementById('modal-libro');
  const formLibro = document.getElementById('formulario-libro');
  const btnAgregar = document.getElementById('boton-agregar-libro');
  const btnCerrarModal = document.getElementById('boton-cerrar-modal');
  const btnCancelarModal = document.getElementById('boton-cancelar-modal');
  const tituloModal = document.getElementById('modal-titulo');
  const btnGuardar = document.getElementById('boton-guardar-libro');

  function abrirModalCrear() {
    if (!modal || !formLibro) return;
    formLibro.reset();
    document.getElementById('libro-id').value = '';
    limpiarErroresFormulario(formLibro);
    if (tituloModal) tituloModal.textContent = 'Agregar libro';
    if (btnGuardar) btnGuardar.textContent = 'Guardar libro';
    modal.showModal();
    const primerCampo = document.getElementById('libro-titulo');
    if (primerCampo) primerCampo.focus();
  }

  function abrirModalEditar(id) {
    if (!modal || !formLibro) return;
    const libro = librosBase.find((l) => l.id === id);
    if (!libro) return;

    formLibro.reset();
    limpiarErroresFormulario(formLibro);

    document.getElementById('libro-id').value = libro.id;
    document.getElementById('libro-titulo').value = libro.titulo || '';
    document.getElementById('libro-autor').value = libro.autor || '';
    document.getElementById('libro-editorial').value = libro.editorial || '';
    document.getElementById('libro-categoria').value = libro.categoria || '';
    document.getElementById('libro-anio').value = libro.anioPublicacion || '';
    document.getElementById('libro-isbn').value = libro.isbn || '';
    document.getElementById('libro-precio').value = libro.precio ?? '';
    document.getElementById('libro-stock').value = libro.stock ?? '';
    document.getElementById('libro-stock-minimo').value = libro.stockMinimo ?? '';
    document.getElementById('libro-codigo').value = libro.codigo || '';

    if (tituloModal) tituloModal.textContent = 'Editar libro';
    if (btnGuardar) btnGuardar.textContent = 'Guardar cambios';
    modal.showModal();
    const primerCampo = document.getElementById('libro-titulo');
    if (primerCampo) primerCampo.focus();
  }

  function cerrarModal() {
    if (modal && modal.open) {
      modal.close();
      limpiarErroresFormulario(formLibro);
    }
  }

  if (btnAgregar) btnAgregar.addEventListener('click', abrirModalCrear);
  if (btnCerrarModal) btnCerrarModal.addEventListener('click', cerrarModal);
  if (btnCancelarModal) btnCancelarModal.addEventListener('click', cerrarModal);

  // Cerrar al hacer clic en el backdrop fuera del contenido
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) cerrarModal();
    });
  }

  // Guardar formulario (Crear o Actualizar)
  if (formLibro) {
    formLibro.addEventListener('submit', (e) => {
      e.preventDefault();

      const idVal = document.getElementById('libro-id').value;
      const esEdicion = Boolean(idVal);
      const idEdicion = esEdicion ? Number(idVal) : null;

      const datos = {
        titulo: document.getElementById('libro-titulo').value,
        autor: document.getElementById('libro-autor').value,
        editorial: document.getElementById('libro-editorial').value,
        categoria: document.getElementById('libro-categoria').value,
        anioPublicacion: document.getElementById('libro-anio').value,
        isbn: document.getElementById('libro-isbn').value,
        precio: document.getElementById('libro-precio').value,
        stock: document.getElementById('libro-stock').value,
        stockMinimo: document.getElementById('libro-stock-minimo').value,
        codigo: document.getElementById('libro-codigo').value
      };

      const errores = validarFormularioLibro(datos, librosBase, idEdicion);
      if (Object.keys(errores).length > 0) {
        mostrarErroresFormulario(formLibro, errores);
        return;
      }

      limpiarErroresFormulario(formLibro);

      if (esEdicion) {
        // ACTUALIZAR libro existente
        const libro = librosBase.find((l) => l.id === idEdicion);
        if (libro) {
          libro.titulo = datos.titulo.trim();
          libro.autor = datos.autor.trim();
          libro.editorial = datos.editorial.trim();
          libro.categoria = datos.categoria;
          libro.anioPublicacion = Number(datos.anioPublicacion);
          libro.isbn = datos.isbn.trim();
          libro.precio = Number(datos.precio);
          libro.stock = Number(datos.stock);
          libro.stockMinimo = Number(datos.stockMinimo);
          libro.activo = libro.stock > 0;
          if (datos.codigo && datos.codigo.trim().length > 0) {
            libro.codigo = datos.codigo.trim().toUpperCase();
          }
        }
      } else {
        // CREAR nuevo libro
        const maxId = librosBase.reduce((max, l) => Math.max(max, Number(l.id) || 0), 0);
        const nuevoId = maxId + 1;
        const codigoFinal = (datos.codigo && datos.codigo.trim().length > 0)
          ? datos.codigo.trim().toUpperCase()
          : `LIB${String(nuevoId).padStart(3, '0')}`;

        const nuevoLibro = {
          id: nuevoId,
          codigo: codigoFinal,
          titulo: datos.titulo.trim(),
          categoria: datos.categoria,
          precio: Number(datos.precio),
          stock: Number(datos.stock),
          stockMinimo: Number(datos.stockMinimo),
          autor: datos.autor.trim(),
          editorial: datos.editorial.trim(),
          isbn: datos.isbn.trim(),
          anioPublicacion: Number(datos.anioPublicacion),
          activo: Number(datos.stock) > 0
        };

        // Agregar al inicio para visualización inmediata
        librosBase.unshift(nuevoLibro);
        if (Array.isArray(libros) && !libros.includes(nuevoLibro)) {
          libros.unshift(nuevoLibro);
        }
      }

      cerrarModal();
      recargarVista();
    });
  }

  // Delegación de eventos para Editar y Eliminar en tarjetas
  contenedor.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;

    const id = Number(boton.dataset.id);

    if (boton.dataset.accion === 'editar') {
      abrirModalEditar(id);
    } else if (boton.dataset.accion === 'eliminar') {
      const libro = librosBase.find((l) => l.id === id);
      if (!libro) return;

      const confirmado = window.confirm(
        `¿Estás seguro de que deseas eliminar el libro "${libro.titulo}"?\n\nEsta acción no se puede deshacer.`
      );
      if (!confirmado) return;

      // ELIMINAR del arreglo en memoria
      const idxBase = librosBase.findIndex((l) => l.id === id);
      if (idxBase !== -1) librosBase.splice(idxBase, 1);

      if (Array.isArray(libros)) {
        const idxGlobal = libros.findIndex((l) => l.id === id);
        if (idxGlobal !== -1) libros.splice(idxGlobal, 1);
      }

      recargarVista();
    }
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', iniciarCatalogo);
}

// Exportación solo para pruebas en Node (no afecta al navegador).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calcularEstado,
    formatearPrecio,
    filtrarLibros,
    normalizarTexto,
    validarFormularioLibro,
    guardarLibrosEnStorage,
    cargarLibrosIniciales,
    STORAGE_KEY
  };
}