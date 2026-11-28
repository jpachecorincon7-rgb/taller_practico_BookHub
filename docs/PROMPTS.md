# Documento de Prompts y Generación con IA — BookHub

Este documento detalla los prompts utilizados, las técnicas de ingeniería de prompts aplicadas y los ajustes manuales y programáticos realizados a las respuestas generadas por los modelos de Inteligencia Artificial para el proyecto **BookHub**.

---

## 1. Contexto y Objetivos
El objetivo fue generar un dataset complementario de **30 registros de libros** para sumarse a los 5 libros creados manualmente, logrando un total de **35 libros** con precios en pesos colombianos (COP), stock coherente con las reglas de negocio de BookHub y estructura JSON válida.

---

## 2. Prompts Utilizados y Comparativa de Técnicas

### A. Intento 1: Zero-Shot Prompting (Sin ejemplos)
* **Prompt inicial:**
  > *"Genera un JSON con 30 libros para una librería colombiana llamada BookHub con título, autor, editorial, precio y stock."*
* **Resultado:**
  * La IA generó un JSON, pero omitió campos esenciales como `id`, `codigo`, `isbn`, `anioPublicacion`, `stockMinimo` y `activo`.
  * Precios en dólares o con formatos de texto como `"$50 USD"`.
  * Categorías libres y no estandarizadas (ej.: *"Novela romántica"*, *"Fantasía épica colombiana"*).

---

### B. Intento 2: One-Shot Prompting (Con un único ejemplo)
* **Prompt con un ejemplo:**
  > *"Genera un arreglo JSON de 30 libros siguiendo exactamente este formato de ejemplo:*
  > *`{"id":1,"codigo":"LIB001","titulo":"El coronel no tiene quien le escriba","categoria":"Ficción","precio":55000,"stock":18,"stockMinimo":5,"autor":"Gabriel García Márquez","editorial":"Random House","isbn":"9786287638471","anioPublicacion":1961,"activo":true}`*
* **Resultado:**
  * Mejoró notablemente la estructura de claves JSON.
  * **Problemas:** Varios ISBNs tenían menos o más de 13 dígitos, algunos códigos de libros se repitieron (`LIB001`), y se inventaron categorías fuera del catálogo oficial.

---

### C. Intento 3: Few-Shot Prompting con Reglas de Negocio (Técnica Final Aplicada)
* **Técnica:** **Few-Shot Prompting estructurado con System Constraints (restricciones de esquema).**
* **Prompt final:**
  > *"Actúa como un arquitecto de datos. Genera un arreglo JSON de 30 libros colombianos que complementen los IDs del 6 al 35. Debes cumplir estrictamente estas reglas de negocio:*
  > *1. Campos obligatorios: id (entero único del 6 al 35), codigo (formato LIBxxx único de 3 dígitos), titulo (string 2-150 car.), categoria (SOLO una de: 'Ficción', 'No ficción', 'Ciencia', 'Historia', 'Tecnología', 'Biografía', 'Fantasía', 'Infantil', 'Arte', 'Educación'), precio (entero positivo en COP entre 30000 y 150000), stock (entero >= 0), stockMinimo (entero entre 3 y 8), autor (string 2-150 car.), editorial (string 2-150 car.), isbn (string de exactamente 13 dígitos numéricos único), anioPublicacion (entero entre 1450 y 2026), activo (booleano true si stock > 0, false si stock es 0).*
  > *2. Casos de ejemplo requeridos:*
  > *   - Ejemplo disponible: `{"id":1,"codigo":"LIB001","titulo":"El coronel no tiene quien le escriba","categoria":"Ficción","precio":55000,"stock":18,"stockMinimo":5,"autor":"Gabriel García Márquez","editorial":"Random House","isbn":"9786287638471","anioPublicacion":1961,"activo":true}`*
  > *   - Ejemplo stock bajo: `{"id":3,"codigo":"LIB003","titulo":"Breves respuestas a las grandes preguntas","categoria":"Ciencia","precio":52000,"stock":3,"stockMinimo":5,"autor":"Stephen Hawking","editorial":"Planeta","isbn":"9788491990437","anioPublicacion":2018,"activo":true}`*
  > *   - Ejemplo agotado: `{"id":4,"codigo":"LIB004","titulo":"Donde viven los monstruos","categoria":"Infantil","precio":35000,"stock":0,"stockMinimo":6,"autor":"Maurice Sendak","editorial":"Altea","isbn":"9788437223391","anioPublicacion":1963,"activo":false}`*
  > *Devuelve únicamente el arreglo JSON sin texto explicativo."*

---

## 3. Ajustes Realizados a las Respuestas de la IA

A pesar de la precisión del prompt final, la función de validación programática (`validarLibros()` en `js/validacion.js`) detectó inconsistencias sutiles que fueron corregidas:

1. **Corrección de duplicados en ISBN:**
   * La IA tendía a utilizar prefijos ISBN genéricos repetidos en varios libros de prueba. Se unificaron para que cada uno de los 35 libros tenga un ISBN único de 13 dígitos.
2. **Normalización de Categorías:**
   * Algunos libros venían clasificados como *"Literatura"* o *"Desarrollo personal"*. Se ajustaron a las categorías oficiales predefinidas (`Ficción` y `No ficción`).
3. **Consistencia en Estado `activo`:**
   * En dos libros con `stock: 0`, el campo `activo` había sido puesto como `true`. Se corrigió a `false` para ser consistente con la regla de negocio de stock disponible.
4. **Formato numérico:**
   * Se aseguró que `precio`, `stock`, `stockMinimo` y `anioPublicacion` fueran estrictamente enteros de JavaScript (`typeof === 'number'`) y no cadenas de texto con símbolos de moneda.
