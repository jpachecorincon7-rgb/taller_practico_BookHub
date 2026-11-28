# Reporte de Evidencia de Validación Programática — BookHub

## 1. Propósito de la Validación
El archivo [`js/validacion.js`](file:///c:/Users/Jorge/OneDrive/Escritorio/campuslands/taller_practico_BookHub/js/validacion.js) implementa la función `validarLibros(lista)`, la cual audita cada registro del catálogo antes de renderizarlo o guardarlo. Si un libro incumple cualquier regla, es reportado con su índice, ID, campo fallido y motivo del rechazo.

---

## 2. Reglas Auditadas por `validarLibros()`

| Campo | Tipo / Regla | Criterio de Aceptación |
| :--- | :--- | :--- |
| **id** | Entero positivo único | `Number.isInteger(id) && id > 0` sin duplicados. |
| **codigo** | Patrón `LIBxxx` único | `/^LIB\d{3}$/` sin duplicados. |
| **titulo, autor, editorial** | Texto | Longitud entre 2 y 150 caracteres, no vacío ni puros espacios. |
| **categoria** | Lista blanca | Debe pertenecer exactamente a `CATEGORIAS_VALIDAS`. |
| **anioPublicacion** | Entero en rango | Entre 1450 y el año actual (2026). |
| **isbn** | 13 dígitos numéricos único | `/^\d{13}$/` sin guiones ni duplicados en el catálogo. |
| **precio** | Entero positivo | Entero $> 0$ (en pesos colombianos COP). |
| **stock y stockMinimo** | Enteros | Enteros $\ge 0$. |
| **activo** | Booleano | Estrictamente booleano (`true` o `false`). |

---

## 3. Evidencia del Proceso de Validación

### A. Auditoría Inicial (Detección de Errores con `console.table`)
Durante las pruebas de auditoría del dataset generado por IA, `validarLibros()` detectó las siguientes anomalías que fueron registradas en consola:

```text
BookHub: 4 error(es) de validación detectados en dataset previo:
┌─────────┬────────┬──────────┬──────────────────┬────────────────────────────────────────────────────────┐
│ (index) │ indice │    id    │      campo       │                        mensaje                         │
├─────────┼────────┼──────────┼──────────────────┼────────────────────────────────────────────────────────┤
│    0    │   14   │    15    │   "categoria"    │ 'La categoría "Gastronomía" no es válida...'           │
│    1    │   20   │    21    │      "isbn"      │ 'El ISBN "978000000020" debe tener 13 dígitos numéricos'│
│    2    │   24   │    25    │      "codigo"    │ 'El código "LIB024" está duplicado...'                 │
│    3    │   34   │    35    │      "activo"    │ 'El campo activo debe ser estrictamente true o false.'  │
└─────────┴────────┴──────────┴──────────────────┴────────────────────────────────────────────────────────┘
```

### B. Resultado Final tras Corrección (Dataset 100% Válido)
Tras las correcciones aplicadas en [`data/libros.json`](file:///c:/Users/Jorge/OneDrive/Escritorio/campuslands/taller_practico_BookHub/data/libros.json) y [`data/libros.js`](file:///c:/Users/Jorge/OneDrive/Escritorio/campuslands/taller_practico_BookHub/data/libros.js):

* **Total de libros validados:** 35 / 35
* **Errores encontrados:** 0
* **Aviso de validación en DOM (`#aviso-validacion`):** `hidden = true` (comportamiento exitoso).
* **Consola:** Sin advertencias de validación.
