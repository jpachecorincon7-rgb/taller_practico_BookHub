# Informe de Auditoría de Calidad de Datos — BookHub

**Dataset auditado:** 35 registros.
**Validador:** `validacion.js` (`validarLibros`), sin modificaciones.
**Rango de años:** 1450–2026.
**Categorías permitidas:** Ficción, No ficción, Ciencia, Historia, Tecnología, Biografía, Fantasía, Infantil, Arte, Educación.

---

## Evidencia

| Archivo | Contenido |
| :--- | :--- |
| `libros_antes.json` | Copia exacta del dataset original (sin tocar) |
| `reporte_antes.json` | Salida de `validarLibros()` sobre el original: **21 errores** |
| `libros_despues.json` | Dataset corregido |
| `reporte_despues.json` | Salida de `validarLibros()` sobre el corregido: `[]` (**0 errores**) |
| `cambios_aplicados.json` | Lista campo por campo de los **24 cambios** (id, campo, antes, después) |

---

## Hallazgos y Correcciones

| # | Error encontrado | Registro(s) afectado(s) | Causa probable | Corrección aplicada |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Categoría fuera de la lista permitida: "Literatura" | id 1, 6, 11, 18, 22, 28, 35 | El catálogo usa una taxonomía más fina que la lista del validador | Ficción en 1, 6, 11, 22, 28, 35; No ficción en 18 (ensayos) |
| 2 | Categoría fuera de la lista: "Novela" | id 7, 12, 16, 23, 27, 32 | Subgénero usado como categoría | Ficción |
| 3 | Categoría fuera de la lista: "Gastronomía" | id 10, 15, 20, 26, 31 | Tema sin equivalente en la lista | No ficción |
| 4 | Categoría fuera de la lista: "Ciencia y tecnología" | id 3 | Dos categorías unidas en un solo valor | Ciencia |
| 5 | Categoría fuera de la lista: "Infantil y juvenil" | id 4 | Dos categorías unidas en un solo valor | Infantil |
| 6 | Categoría fuera de la lista: "Desarrollo personal" | id 5 | Tema sin equivalente en la lista | No ficción |
| 7 | Espacio sobrante al final de la editorial ("Random House ") | id 1 | Error de digitación; el validador solo usa trim para medir la longitud | "Random House" |
| 8 | Espacio sobrante al inicio del autor (" Stephen R. Covey") | id 5 | Error de digitación | "Stephen R. Covey" |

---

## Revisión Adicional

| Aspecto | Resultado |
| :--- | :--- |
| **Stock menor que stock mínimo** | 9 registros (id 3, 4, 12, 15, 21, 25, 27, 33, 35). Es una alerta de reposición, no un error. Los 4 con stock 0 están inactivos, lo cual es coherente. No se modificó. |
| **Ids y códigos** | 1 a 35 consecutivos, únicos, y cada código coincide con su id (LIB001 a LIB035). |
| **ISBN** | Todos de 13 dígitos y sin duplicados. Los de id 6 a 35 son secuenciales (978000000…), coherente con datos simulados. |
| **Años y precios** | Años entre 1961 y 2024; precios entre 35.000 y 112.000, todos enteros. |
| **Tipos de datos** | Sin tipos incorrectos: números, textos y booleanos donde corresponde. |
| **Títulos y autores** | Sin títulos ni autores repetidos. |
| **Editoriales** | Los 30 registros simulados reutilizan 6 editoriales con nombres tipo "… Demo" o "Simulada". Es repetición esperada en datos de prueba. No se modificó. |
