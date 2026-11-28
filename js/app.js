/**
 * BookHub - app.js
 * Funciones clave del sistema, CRUD reactivo, persistencia y visualización con Chart.js
 */

const STORAGE_KEY = 'bookhub_libros';

// Estado global de la aplicación
let librosBase = [];
let librosFiltrados = [];
let instanciaGrafico = null;

const formatoCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

function formatearPrecio(valor) {
  return formatoCOP.format(valor);
}

function calcularEstado(libro) {
  if (libro.stock === 0) {
    return { texto: 'Agotado', clase: 'badge-stock-out' };
  }
  if (libro.stock <= libro.stockMinimo) {
    return { texto: 'Stock bajo', clase: 'badge-stock-low' };
  }
  return { texto: 'Disponible', clase: 'badge-stock-ok' };
}

function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/* ========================================================================== */
/* VALIDACIÓN DE FORMULARIO                                                   */
/* ========================================================================== */

function validarFormularioLibro(datos, listaLibros, idEdicion = null) {
  const errores = {};
  const anioMax = new Date().getFullYear();

  // 1. Título
  if (!datos.titulo || datos.titulo.trim().length === 0) {
    errores.titulo = 'El título es obligatorio.';
  } else if (datos.titulo.trim().length < 2 || datos.titulo.trim().length > 150) {
    errores.titulo = 'El título debe tener entre 2 y 150 caracteres.';
  }

  // 2. Autor
  if (!datos.autor || datos.autor.trim().length === 0) {
    errores.autor = 'El autor es obligatorio.';
  } else if (datos.autor.trim().length < 2 || datos.autor.trim().length > 150) {
    errores.autor = 'El autor debe tener entre 2 y 150 caracteres.';
  }

  // 3. Editorial
  if (!datos.editorial || datos.editorial.trim().length === 0) {
    errores.editorial = 'La editorial es obligatoria.';
  } else if (datos.editorial.trim().length < 2 || datos.editorial.trim().length > 150) {
    errores.editorial = 'La editorial debe tener entre 2 y 150 caracteres.';
  }

  // 4. Categoría
  const categoriasValidas = (typeof CATEGORIAS_VALIDAS !== 'undefined')
    ? CATEGORIAS_VALIDAS
    : ['Ficción', 'No ficción', 'Ciencia', 'Historia', 'Tecnología', 'Biografía', 'Fantasía', 'Infantil', 'Arte', 'Educación'];
  if (!datos.categoria) {
    errores.categoria = 'La categoría es obligatoria.';
  } else if (!categoriasValidas.includes(datos.categoria)) {
    errores.categoria = 'Categoría no válida.';
  }

  // 5. Año
  if (datos.anioPublicacion === '' || isNaN(datos.anioPublicacion)) {
    errores.anioPublicacion = 'El año de publicación es obligatorio.';
  } else {
    const anio = Number(datos.anioPublicacion);
    if (!Number.isInteger(anio) || anio < 1450 || anio > anioMax) {
      errores.anioPublicacion = `El año debe ser un número entero entre 1450 y ${anioMax}.`;
    }
  }

  // 6. ISBN (13 dígitos y único)
  if (!datos.isbn || datos.isbn.trim().length === 0) {
    errores.isbn = 'El ISBN es obligatorio.';
  } else if (!/^\d{13}$/.test(datos.isbn.trim())) {
    errores.isbn = 'El ISBN debe tener exactamente 13 dígitos numéricos.';
  } else {
    const isbnTrim = datos.isbn.trim();
    const duplicado = listaLibros.some((l) => l.isbn === isbnTrim && Number(l.id) !== Number(idEdicion));
    if (duplicado) {
      errores.isbn = 'Ya existe otro libro registrado con este mismo ISBN.';
    }
  }

  // 7. Precio (> 0)
  if (datos.precio === '' || isNaN(datos.precio)) {
    errores.precio = 'El precio es obligatorio.';
  } else {
    const precio = Number(datos.precio);
    if (!Number.isInteger(precio) || precio <= 0) {
      errores.precio = 'El precio debe ser un número entero mayor que cero.';
    }
  }

  // 8. Stock (>= 0)
  if (datos.stock === '' || isNaN(datos.stock)) {
    errores.stock = 'El stock es obligatorio.';
  } else {
    const stock = Number(datos.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      errores.stock = 'El stock debe ser un número entero mayor o igual a cero.';
    }
  }

  // 9. Stock mínimo (>= 0)
  if (datos.stockMinimo === '' || isNaN(datos.stockMinimo)) {
    errores.stockMinimo = 'El stock mínimo es obligatorio.';
  } else {
    const stockMin = Number(datos.stockMinimo);
    if (!Number.isInteger(stockMin) || stockMin < 0) {
      errores.stockMinimo = 'El stock mínimo debe ser un número entero mayor o igual a cero.';
    }
  }

  // 10. Código interno
  if (datos.codigo && datos.codigo.trim().length > 0) {
    const cod = datos.codigo.trim().toUpperCase();
    if (!/^LIB\d{3}$/.test(cod)) {
      errores.codigo = 'El código debe tener el formato LIB seguido de tres dígitos (ej.: LIB001).';
    } else {
      const duplicadoCod = listaLibros.some((l) => l.codigo === cod && Number(l.id) !== Number(idEdicion));
      if (duplicadoCod) {
        errores.codigo = 'Ya existe otro libro con este código.';
      }
    }
  }

  return errores;
}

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
    document.getElementById(primerId)?.focus();
  }
}

function actualizarOpcionesSelects() {
  const selectCategoria = document.getElementById('filtro-categoria');
  const selectEditorial = document.getElementById('filtro-editorial');

  if (selectCategoria) {
    const catActual = selectCategoria.value;
    const categorias = [...new Set(librosBase.map((l) => l.categoria).filter(Boolean))].sort((a, b) => a.localeCompare('es'));
    selectCategoria.replaceChildren();
    const opcTodas = document.createElement('option');
    opcTodas.value = '';
    opcTodas.textContent = 'Todas las categorías';
    selectCategoria.append(opcTodas);
    categorias.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      selectCategoria.append(opt);
    });
    if (categorias.includes(catActual)) selectCategoria.value = catActual;
  }

  if (selectEditorial) {
    const editActual = selectEditorial.value;
    const editoriales = [...new Set(librosBase.map((l) => l.editorial).filter(Boolean))].sort((a, b) => a.localeCompare('es'));
    selectEditorial.replaceChildren();
    const opcTodas = document.createElement('option');
    opcTodas.value = '';
    opcTodas.textContent = 'Todas las editoriales';
    selectEditorial.append(opcTodas);
    editoriales.forEach((e) => {
      const opt = document.createElement('option');
      opt.value = e;
      opt.textContent = e;
      selectEditorial.append(opt);
    });
    if (editoriales.includes(editActual)) selectEditorial.value = editActual;
  }
}

/* ========================================================================== */
/* 1. cargarLibros()                                                          */
/* Consultar localStorage; si no hay datos guardados, cargar libros.json.     */
/* ========================================================================== */
async function cargarLibros() {
  const aviso = document.getElementById('aviso-validacion');

  // 1. Consultar localStorage
  try {
    const datosGuardados = localStorage.getItem(STORAGE_KEY);
    if (datosGuardados) {
      const parseados = JSON.parse(datosGuardados);
      if (Array.isArray(parseados) && parseados.length > 0) {
        librosBase = (typeof obtenerLibrosValidos === 'function')
          ? obtenerLibrosValidos(parseados, aviso)
          : parseados;
        librosFiltrados = [...librosBase];
        return librosBase;
      }
    }
  } catch (error) {
    console.warn('BookHub: Error al leer localStorage. Cargando dataset base:', error);
  }

  // 2. Si no hay datos guardados, cargar libros.json con fetch()
  try {
    const respuesta = await fetch('data/libros.json');
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status} al cargar data/libros.json`);
    }
    const librosJson = await respuesta.json();
    librosBase = (typeof obtenerLibrosValidos === 'function')
      ? obtenerLibrosValidos(librosJson, aviso)
      : librosJson;
    guardarLibros();
    librosFiltrados = [...librosBase];
    return librosBase;
  } catch (error) {
    console.warn(
      'BookHub: No se pudo cargar data/libros.json mediante fetch() (requiere servidor local). ' +
      'Usando dataset de respaldo:',
      error
    );
    const respaldo = (typeof libros !== 'undefined' && Array.isArray(libros)) ? libros : [];
    librosBase = (typeof obtenerLibrosValidos === 'function')
      ? obtenerLibrosValidos(respaldo, aviso)
      : respaldo;
    guardarLibros();
    librosFiltrados = [...librosBase];
    return librosBase;
  }
}

/* ========================================================================== */
/* 2. guardarLibros()                                                         */
/* Serializar el arreglo a JSON y guardarlo en localStorage.                  */
/* ========================================================================== */
function guardarLibros() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(librosBase));
  } catch (error) {
    console.error('BookHub: Error al serializar y guardar en localStorage:', error);
  }
}

/* ========================================================================== */
/* 3. renderizarLibros(lista)                                                 */
/* Construir las tarjetas y actualizar el DOM.                                */
/* ========================================================================== */
function renderizarLibros(lista = librosFiltrados) {
  librosFiltrados = lista;
  const contenedor = document.getElementById('lista-catalogo');

  if (contenedor) {
    contenedor.replaceChildren();

    if (lista.length === 0) {
      const vacio = document.createElement('li');
      vacio.className = 'catalog-empty';
      vacio.textContent = 'No se encontraron libros que coincidan con los filtros aplicados.';
      contenedor.append(vacio);
    } else {
      const fragmento = document.createDocumentFragment();
      lista.forEach((libro) => {
        const item = document.createElement('li');
        const tarjeta = document.createElement('article');
        tarjeta.className = 'catalog-card';
        tarjeta.dataset.id = libro.id;
        const idTitulo = `catalogo-libro-${libro.id}`;
        tarjeta.setAttribute('aria-labelledby', idTitulo);

        // Badge de estado calculado
        const estado = calcularEstado(libro);
        const badge = document.createElement('span');
        badge.className = `badge ${estado.clase}`;
        badge.textContent = estado.texto;
        tarjeta.append(badge);

        // Título del libro
        const titulo = document.createElement('h3');
        titulo.className = 'catalog-card-title';
        titulo.id = idTitulo;
        titulo.textContent = libro.titulo;
        tarjeta.append(titulo);

        // Categoría y año de publicación
        const meta = document.createElement('p');
        meta.className = 'catalog-card-meta';
        meta.textContent = `${libro.categoria} · ${libro.anioPublicacion}`;
        tarjeta.append(meta);

        // Precio en COP
        const precioP = document.createElement('p');
        precioP.className = 'catalog-card-price';
        precioP.textContent = `${formatearPrecio(libro.precio)} `;
        const abbr = document.createElement('abbr');
        abbr.title = 'pesos colombianos';
        abbr.textContent = 'COP';
        precioP.append(abbr);
        tarjeta.append(precioP);

        // Stock disponible
        const stockP = document.createElement('p');
        stockP.className = 'catalog-card-stock';
        stockP.textContent = `Stock disponible: ${libro.stock}`;
        tarjeta.append(stockP);

        // Autor, editorial e ISBN
        const dl = document.createElement('dl');
        dl.className = 'catalog-card-details';

        const dtAutor = document.createElement('dt');
        dtAutor.textContent = 'Autor';
        const ddAutor = document.createElement('dd');
        ddAutor.textContent = libro.autor;

        const dtEditorial = document.createElement('dt');
        dtEditorial.textContent = 'Editorial';
        const ddEditorial = document.createElement('dd');
        ddEditorial.textContent = libro.editorial;

        const dtIsbn = document.createElement('dt');
        dtIsbn.textContent = 'ISBN';
        const ddIsbn = document.createElement('dd');
        ddIsbn.textContent = libro.isbn;

        dl.append(dtAutor, ddAutor, dtEditorial, ddEditorial, dtIsbn, ddIsbn);
        tarjeta.append(dl);

        // Botones Editar y Eliminar
        const acciones = document.createElement('div');
        acciones.className = 'catalog-card-actions';

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'button button-primary';
        btnEditar.dataset.accion = 'editar';
        btnEditar.dataset.id = libro.id;
        btnEditar.setAttribute('aria-label', `Editar el libro ${libro.titulo}`);
        btnEditar.textContent = 'Editar';

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'button button-danger';
        btnEliminar.dataset.accion = 'eliminar';
        btnEliminar.dataset.id = libro.id;
        btnEliminar.setAttribute('aria-label', `Eliminar el libro ${libro.titulo}`);
        btnEliminar.textContent = 'Eliminar';

        acciones.append(btnEditar, btnEliminar);
        tarjeta.append(acciones);

        item.append(tarjeta);
        fragmento.append(item);
      });
      contenedor.append(fragmento);
    }
  }

  // Si existe tabla (en dashboard.html), sincronizar filas
  const cuerpoTabla = document.querySelector('.books-table tbody');
  if (cuerpoTabla) {
    cuerpoTabla.replaceChildren();
    lista.forEach((libro) => {
      const fila = document.createElement('tr');
      const estado = calcularEstado(libro);
      fila.innerHTML = `
        <td class="cell-code">${libro.codigo}</td>
        <th scope="row" class="cell-title">${libro.titulo}</th>
        <td>${libro.categoria}</td>
        <td class="cell-num">${formatearPrecio(libro.precio)}</td>
        <td class="cell-num">${libro.stock}</td>
        <td>${libro.autor}</td>
        <td><span class="badge ${estado.clase}">${estado.texto}</span></td>
        <td>
          <div class="actions">
            <button type="button" class="btn-action btn-edit button button-primary" data-accion="editar" data-id="${libro.id}" aria-label="Editar ${libro.titulo}">Editar</button>
            <button type="button" class="btn-action btn-delete button button-danger" data-accion="eliminar" data-id="${libro.id}" aria-label="Eliminar ${libro.titulo}">Eliminar</button>
          </div>
        </td>
      `;
      cuerpoTabla.append(fila);
    });
  }

  // Resumen numérico en el catálogo
  const resumen = document.getElementById('resumen-catalogo');
  if (resumen) {
    const conteo = { Disponible: 0, 'Stock bajo': 0, Agotado: 0 };
    lista.forEach((l) => {
      const t = calcularEstado(l).texto;
      conteo[t] = (conteo[t] || 0) + 1;
    });
    resumen.textContent =
      `Mostrando ${lista.length} libro(s) · ` +
      `Disponibles: ${conteo.Disponible} · ` +
      `Stock bajo: ${conteo['Stock bajo']} · ` +
      `Agotados: ${conteo.Agotado}`;
  }
}

/* ========================================================================== */
/* 4. filtrarLibros()                                                         */
/* Aplicar búsqueda y filtros combinados sobre el arreglo original.           */
/* ========================================================================== */
function filtrarLibros() {
  const inputBusqueda = document.getElementById('filtro-busqueda');
  const selectCategoria = document.getElementById('filtro-categoria');
  const selectEditorial = document.getElementById('filtro-editorial');
  const selectEstado = document.getElementById('filtro-estado');

  const termino = normalizarTexto(inputBusqueda ? inputBusqueda.value : '');
  const categoria = selectCategoria ? selectCategoria.value : '';
  const editorial = selectEditorial ? selectEditorial.value : '';
  const estado = selectEstado ? selectEstado.value : '';

  const filtrados = librosBase.filter((libro) => {
    // Búsqueda en tiempo real por título, autor, editorial o ISBN
    if (termino) {
      const coincide = [libro.titulo, libro.autor, libro.editorial, libro.isbn].some(
        (campo) => normalizarTexto(campo).includes(termino)
      );
      if (!coincide) return false;
    }
    // Filtro por categoría
    if (categoria && libro.categoria !== categoria) return false;
    // Filtro por editorial
    if (editorial && libro.editorial !== editorial) return false;
    // Filtro por estado de inventario
    if (estado && calcularEstado(libro).texto !== estado) return false;

    return true;
  });

  renderizarLibros(filtrados);
  return filtrados;
}

/* ========================================================================== */
/* 5. abrirModal(id)                                                          */
/* Abrir el formulario; si recibe un ID, precargar los datos para editar.     */
/* ========================================================================== */
function abrirModal(id) {
  const modal = document.getElementById('modal-libro');
  const form = document.getElementById('formulario-libro');
  if (!modal || !form) return;

  const tituloModal = document.getElementById('modal-titulo');
  const btnGuardar = document.getElementById('boton-guardar-libro');

  form.reset();
  limpiarErroresFormulario(form);

  if (id !== undefined && id !== null && id !== '') {
    // Modo edición: precargar datos del libro
    const libro = librosBase.find((l) => Number(l.id) === Number(id));
    if (!libro) return;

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
  } else {
    // Modo creación
    document.getElementById('libro-id').value = '';
    if (tituloModal) tituloModal.textContent = 'Agregar libro';
    if (btnGuardar) btnGuardar.textContent = 'Guardar libro';
  }

  modal.showModal();
  document.getElementById('libro-titulo')?.focus();
}

/* ========================================================================== */
/* 6. guardarLibro()                                                          */
/* Validar el formulario, agregar o actualizar el libro y persistir.          */
/* ========================================================================== */
function guardarLibro() {
  const form = document.getElementById('formulario-libro');
  const modal = document.getElementById('modal-libro');
  if (!form) return false;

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
    mostrarErroresFormulario(form, errores);
    return false;
  }

  limpiarErroresFormulario(form);

  if (esEdicion) {
    const libro = librosBase.find((l) => Number(l.id) === idEdicion);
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

    librosBase.unshift(nuevoLibro);
  }

  if (modal && modal.open) {
    modal.close();
  }

  // Persistir cambios en localStorage
  guardarLibros();

  // Actualizar indicadores KPI, gráfico y DOM
  actualizarKPIs();
  actualizarGrafico();
  actualizarOpcionesSelects();
  filtrarLibros();

  return true;
}

/* ========================================================================== */
/* 7. eliminarLibro(id)                                                       */
/* Eliminar el libro, guardar los cambios y volver a renderizar.              */
/* ========================================================================== */
function eliminarLibro(id) {
  const libro = librosBase.find((l) => Number(l.id) === Number(id));
  if (!libro) return;

  const confirmado = window.confirm(
    `¿Estás seguro de que deseas eliminar el libro "${libro.titulo}"?\n\nEsta acción no se puede deshacer.`
  );
  if (!confirmado) return;

  const index = librosBase.findIndex((l) => Number(l.id) === Number(id));
  if (index !== -1) {
    librosBase.splice(index, 1);
  }

  // Persistir cambios en localStorage
  guardarLibros();

  // Actualizar indicadores KPI, gráfico y DOM
  actualizarKPIs();
  actualizarGrafico();
  actualizarOpcionesSelects();
  filtrarLibros();
}

/* ========================================================================== */
/* 8. actualizarKPIs()                                                        */
/* Recalcular libros registrados, inventario bajo y valor del inventario.     */
/* ========================================================================== */
function actualizarKPIs() {
  const librosRegistrados = librosBase.length;
  const inventarioBajo = librosBase.filter((l) => Number(l.stock) <= Number(l.stockMinimo)).length;
  const valorInventario = librosBase.reduce(
    (sum, l) => sum + (Number(l.precio) * Number(l.stock)),
    0
  );

  const elRegistrados = document.querySelector('[data-kpi="libros-registrados"]');
  if (elRegistrados) {
    elRegistrados.textContent = librosRegistrados;
  }

  const elBajo = document.querySelector('[data-kpi="inventario-bajo"]');
  if (elBajo) {
    elBajo.textContent = inventarioBajo;
  }

  const elValor = document.querySelector('[data-kpi="valor-inventario"]');
  if (elValor) {
    elValor.innerHTML = `${formatearPrecio(valorInventario)} <abbr title="pesos colombianos">COP</abbr>`;
  }
}

/* ========================================================================== */
/* 9. actualizarGrafico()                                                     */
/* Recalcular el conteo por categoría y actualizar Chart.js.                  */
/* ========================================================================== */
function actualizarGrafico() {
  const canvas = document.getElementById('grafico-categorias');
  if (!canvas || typeof Chart === 'undefined') return;

  // Conteo de libros por categoría
  const conteo = {};
  librosBase.forEach((libro) => {
    const cat = libro.categoria || 'Sin categoría';
    conteo[cat] = (conteo[cat] || 0) + 1;
  });

  const categorias = Object.keys(conteo).sort((a, b) => a.localeCompare('es'));
  const cantidades = categorias.map((cat) => conteo[cat]);

  if (instanciaGrafico) {
    instanciaGrafico.data.labels = categorias;
    instanciaGrafico.data.datasets[0].data = cantidades;
    instanciaGrafico.update();
  } else {
    const ctx = canvas.getContext('2d');
    instanciaGrafico = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: categorias,
        datasets: [{
          label: 'Cantidad de libros',
          data: cantidades,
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
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: (context) => ` ${context.parsed.y} libro(s)`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              precision: 0
            },
            grid: {
              color: 'rgba(43, 42, 40, 0.08)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }
}

/* ========================================================================== */
/* INICIALIZACIÓN Y EVENTOS                                                   */
/* ========================================================================== */

async function inicializarApp() {
  await cargarLibros();

  // Poblar categorías en el formulario modal
  const selectCatModal = document.getElementById('libro-categoria');
  if (selectCatModal) {
    const categoriasValidas = (typeof CATEGORIAS_VALIDAS !== 'undefined')
      ? CATEGORIAS_VALIDAS
      : ['Ficción', 'No ficción', 'Ciencia', 'Historia', 'Tecnología', 'Biografía', 'Fantasía', 'Infantil', 'Arte', 'Educación'];
    selectCatModal.replaceChildren();
    const optDefecto = document.createElement('option');
    optDefecto.value = '';
    optDefecto.textContent = 'Selecciona una categoría';
    selectCatModal.append(optDefecto);
    categoriasValidas.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      selectCatModal.append(opt);
    });
  }

  // Poblar selects de filtros
  actualizarOpcionesSelects();

  // Actualizar indicadores iniciales, gráfico y tarjetas
  actualizarKPIs();
  actualizarGrafico();
  filtrarLibros();

  // Eventos de controles de filtrado
  const inputBusqueda = document.getElementById('filtro-busqueda');
  const selectCategoria = document.getElementById('filtro-categoria');
  const selectEditorial = document.getElementById('filtro-editorial');
  const selectEstado = document.getElementById('filtro-estado');
  const botonLimpiar = document.getElementById('boton-limpiar-filtros');
  const formFiltros = document.getElementById('formulario-filtros');

  if (inputBusqueda) inputBusqueda.addEventListener('input', filtrarLibros);
  if (selectCategoria) selectCategoria.addEventListener('change', filtrarLibros);
  if (selectEditorial) selectEditorial.addEventListener('change', filtrarLibros);
  if (selectEstado) selectEstado.addEventListener('change', filtrarLibros);

  if (formFiltros) {
    formFiltros.addEventListener('submit', (e) => {
      e.preventDefault();
      filtrarLibros();
    });
  }

  if (botonLimpiar) {
    botonLimpiar.addEventListener('click', () => {
      if (inputBusqueda) inputBusqueda.value = '';
      if (selectCategoria) selectCategoria.value = '';
      if (selectEditorial) selectEditorial.value = '';
      if (selectEstado) selectEstado.value = '';
      const inputHeader = document.getElementById('campo-busqueda-encabezado');
      if (inputHeader) inputHeader.value = '';
      filtrarLibros();
      inputBusqueda?.focus();
    });
  }

  // Sincronización con buscador del encabezado
  const inputHeader = document.getElementById('campo-busqueda-encabezado');
  if (inputHeader && inputBusqueda) {
    inputHeader.addEventListener('input', () => {
      inputBusqueda.value = inputHeader.value;
      filtrarLibros();
    });
    const formHeader = document.getElementById('formulario-busqueda-encabezado');
    if (formHeader) {
      formHeader.addEventListener('submit', (e) => {
        e.preventDefault();
        inputBusqueda.value = inputHeader.value;
        filtrarLibros();
      });
    }
  }

  // Eventos del modal
  const btnAgregar = document.getElementById('boton-agregar-libro');
  const btnCerrarModal = document.getElementById('boton-cerrar-modal');
  const btnCancelarModal = document.getElementById('boton-cancelar-modal');
  const modal = document.getElementById('modal-libro');
  const formLibro = document.getElementById('formulario-libro');

  if (btnAgregar) btnAgregar.addEventListener('click', () => abrirModal());
  if (btnCerrarModal) btnCerrarModal.addEventListener('click', () => modal?.close());
  if (btnCancelarModal) btnCancelarModal.addEventListener('click', () => modal?.close());

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.close();
    });
  }

  if (formLibro) {
    formLibro.addEventListener('submit', (e) => {
      e.preventDefault();
      guardarLibro();
    });

    formLibro.addEventListener('input', (e) => {
      const input = e.target;
      if (input && input.classList.contains('is-invalid')) {
        input.classList.remove('is-invalid');
        const errElem = document.getElementById(`error-${input.id}`);
        if (errElem) {
          errElem.textContent = '';
          errElem.classList.remove('is-visible');
        }
      }
    });
  }

  // Delegación de eventos en contenedor de tarjetas o tabla
  document.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    if (boton.dataset.accion === 'editar') {
      abrirModal(id);
    } else if (boton.dataset.accion === 'eliminar') {
      eliminarLibro(id);
    }
  });
}

// Menú lateral responsivo para dashboard
function inicializarSidebar() {
  document.querySelectorAll('[data-sidebar-toggle]').forEach((toggle) => {
    const sidebar = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!sidebar) return;

    let isOpen = false;
    const setOpen = (open) => {
      isOpen = open;
      sidebar.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      const icon = toggle.querySelector('[data-sidebar-icon]');
      if (icon) icon.textContent = open ? '×' : '☰';
    };

    toggle.addEventListener('click', () => setOpen(!isOpen));
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    inicializarSidebar();
    inicializarApp();
  });
}

// Exportación global y para Node.js
if (typeof window !== 'undefined') {
  window.cargarLibros = cargarLibros;
  window.guardarLibros = guardarLibros;
  window.renderizarLibros = renderizarLibros;
  window.filtrarLibros = filtrarLibros;
  window.abrirModal = abrirModal;
  window.guardarLibro = guardarLibro;
  window.eliminarLibro = eliminarLibro;
  window.actualizarKPIs = actualizarKPIs;
  window.actualizarGrafico = actualizarGrafico;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    cargarLibros,
    guardarLibros,
    renderizarLibros,
    filtrarLibros,
    abrirModal,
    guardarLibro,
    eliminarLibro,
    actualizarKPIs,
    actualizarGrafico,
    validarFormularioLibro,
    calcularEstado,
    formatearPrecio
  };
}
