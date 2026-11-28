# 📚 BookHub — Taller Práctico de Desarrollo Web

Librería digital colombiana de libros impresos. Proyecto desarrollado con HTML5 semántico, CSS3 moderno (Grid, Flexbox, Container Queries, Mobile-First), JavaScript vanilla ES6+, persistencia en `localStorage` y visualización estadística con **Chart.js**.

---

## 🚀 Estructura del Proyecto

```text
taller_practico_BookHub/
├── index.html              # Landing page principal funcional
├── catalogo.html           # Vista del catálogo interactivo (Tarjetas, Filtros, Modal, KPIs, Gráfico)
├── dashboard.html          # Panel de administración e inventario integrado
├── styles.css              # Hoja de estilos principal (compatibilidad raíz)
├── css/
│   ├── styles.css          # Estilos completos de BookHub y catálogo
│   └── dashboard.css       # Estilos del panel administrativo (KPIs y tabla)
├── js/
│   ├── app.js              # 9 funciones clave del sistema, CRUD, persistencia y Chart.js
│   ├── catalogo.js         # Controlador específico de interacción del catálogo
│   └── validacion.js       # Motor de validación programática (35 reglas de negocio)
├── data/
│   ├── libros.json         # Dataset inicial en JSON (5 manuales + 30 generados con IA)
│   └── libros.js           # Dataset JS para compatibilidad y respaldos
├── docs/
│   ├── PROMPTS.md          # Documento de prompts, técnicas de IA y ajustes realizados
│   └── VALIDACION_EVIDENCIA.md # Evidencia de auditoría y reporte de validación
└── screenshots/
    └── README.md           # Guía de capturas de pantalla de la aplicación
```

---

## 📋 Entregables Incluidos

1. **Landing Page Funcional**:
   - `index.html` con diseño institucional, navegación accesible, banners y responsive design.
2. **Dashboard Administrativo**:
   - `dashboard.html` con menú lateral responsivo, 3 tarjetas KPI calculadas y tabla de libros.
3. **Dataset (`data/libros.json`)**:
   - 35 libros en total: **5 registros manuales** y **30 generados con IA** mediante Few-Shot prompting.
4. **Validación Programática (`js/validacion.js`)**:
   - Función `validarLibros()` que audita 35 reglas (unicidad de ID, ISBN de 13 dígitos, precios en COP, rangos de año y stock).
   - Documento de evidencia en `docs/VALIDACION_EVIDENCIA.md`.
5. **Aplicación CRUD y 9 Funciones Clave (`js/app.js`)**:
   - `cargarLibros()`: Carga asíncrona desde `localStorage` o `data/libros.json`.
   - `guardarLibros()`: Persistencia serializada en `localStorage`.
   - `renderizarLibros(lista)`: Construcción dinámica del DOM con cards en CSS Grid.
   - `filtrarLibros()`: Búsqueda y filtros combinados en tiempo real sobre el dataset base.
   - `abrirModal(id)`: Modal accesible (`<dialog>`) para crear o editar libros.
   - `guardarLibro()`: Validación completa y guardado reactivo sin recargar la página.
   - `eliminarLibro(id)`: Confirmación preventiva y eliminación del inventario.
   - `actualizarKPIs()`: Recálculo automático de registrados, stock bajo y valor total.
   - `actualizarGrafico()`: Gráfico interactivo con Chart.js sincronizado tras cada operación.
6. **Gráfico Estadístico (Chart.js)**:
   - Gráfico de barras que agrupa y visualiza la cantidad de libros por categoría en tiempo real.
7. **Documento de Prompts (`docs/PROMPTS.md`)**:
   - Explicación de Zero-shot, One-shot y Few-shot, prompts utilizados y ajustes aplicados a la IA.

---

## 🛠️ Cómo Ejecutar el Proyecto

Debido a que el proyecto utiliza la API `fetch()` para cargar `data/libros.json`, se debe ejecutar desde un servidor local (no abrir directamente como archivo `file://`):

1. **Con VS Code (Recomendado)**:
   - Instala la extensión **Live Server**.
   - Haz clic derecho en `index.html` o `catalogo.html` y selecciona **«Open with Live Server»**.
2. **Con Node.js**:
   ```bash
   npx serve .
   ```
3. **Con Python**:
   ```bash
   python -m http.server 8000
   ```
Abre en tu navegador: `http://localhost:5500` (o el puerto correspondiente).

---

## 👨‍💻 Autor
Proyecto desarrollado para el taller práctico de **BookHub**.
