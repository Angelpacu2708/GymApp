# GymApp ("Mis entrenos")

PWA para registrar entrenamientos de gimnasio, hermana de FinanceApp (mismo estilo de código). JavaScript puro con módulos ES, sin compilación ni dependencias. Se publica con GitHub Pages desde `docs/`.

## Ejecutar
```powershell
python -m http.server 8000 --directory docs
```
Abrir http://localhost:8000 (no funciona con doble clic en `index.html`).

Importar el Excel (una sola vez): `python tools/excel_to_json.py` crea `mis-datos-excel.json`; en la app, Ajustes > Importar copia.

## Modelo de datos
Tres piezas separadas (ver `defaults.js`):
- **exercises**: catálogo. Cada ejercicio existe una vez; `measure` es `MEASURE.REPS` o `MEASURE.SECONDS`; `bodyweight: true` = el peso es lastre.
- **routines**: plantillas con días y huecos (`slots`). Un hueco tiene `exerciseIds` (el primero es el principal, el resto alternativas) y el objetivo (`sets`, `repsMin`, `repsMax`, `rir`, `note`). `activeRoutineId` marca la activa; las demás quedan archivadas.
- **sessions**: lo que se hizo. Cada entrada apunta a `exerciseId` (no a la rutina), así el historial sobrevive a cambios de rutina. `routineId`, `dayId` y `slotId` son informativos; `dayName` es una copia para mostrar.
- **draft**: entreno en curso o sesión en edición (ver `training.js`). Se guarda en el estado para no perderlo al recargar.

## Mapa de archivos
| Archivo | Responsabilidad |
|---|---|
| `docs/index.html` | Esqueleto: `<main id="view">`, barra de pestañas, `<dialog id="sheet">`, toast |
| `docs/css/styles.css` | Todos los estilos |
| `docs/js/app.js` | Punto de entrada: registra vistas y reparte eventos (`data-action` en clic, `data-input` en cada tecla, `data-change` al salir de la casilla) |
| `docs/js/appState.js` | `oApp`: estado compartido y de navegación; `fnPersist` y búsquedas (`fnFindExercise`, `fnGetActiveRoutine`…) |
| `docs/js/router.js` | `fnGoToView` y `fnRender` |
| `docs/js/store.js` | `localStorage` (clave `gym.v1`), `fnNormalizeState`, `MEASURE`, `fnCreateId` |
| `docs/js/defaults.js` | Estado inicial vacío (es público: nunca poner datos reales) |
| `docs/js/training.js` | Lógica pura: semanas, día sugerido, última vez de un ejercicio, resumen y volumen, borradores |
| `docs/js/sheet.js` | Abrir y cerrar la hoja inferior compartida |
| `docs/js/exercisePicker.js` | Hoja para elegir o crear un ejercicio (`fnOpenExercisePicker`) |
| `docs/js/backup.js` | Exportar e importar la copia JSON |
| `docs/js/homeLink.js` | Enlace "Inicio" a angelpacu2708.github.io (solo si está instalada o se llegó desde allí) |
| `docs/js/views/workout.js` | Vista `entreno`: semana actual, elegir día, empezar |
| `docs/js/views/workoutEditor.js` | Editor del borrador: series, +/− peso, marcar hecha, guardar |
| `docs/js/views/history.js` | Vista `historial`: sesiones por semana, detalle, editar y borrar |
| `docs/js/views/routines.js` | Vista `rutinas`: lista (nueva, duplicar, activar, borrar) y pestaña de ejercicios |
| `docs/js/views/routineEditor.js` | Editor de una rutina: días, huecos, objetivos y alternativas |
| `docs/js/views/exercises.js` | Catálogo de ejercicios |
| `docs/js/views/settings.js` | Vista `ajustes`: copias, importar Excel, borrar datos |
| `docs/js/views/shared.js` | Cabecera de página, texto del objetivo y resumen de series |
| `docs/js/utils/` | `format.js` (números, fechas, escapado), `icons.js`, `toast.js` |
| `docs/sw.js` | Service worker: caché sin conexión, red primero |
| `tools/excel_to_json.py` | Convierte `registro_entrenos.xlsx` en copia importable (semana 1 = 19/10/2026; C lunes, A miércoles, B sábado) |

## Reglas del proyecto
- Al cambiar, añadir o quitar archivos de `docs/`: actualizar `CACHED_FILES` y subir el número de `CACHE_NAME` en `docs/sw.js`.
- Las propiedades de los datos guardados (`exerciseIds`, `repsMin`, `measure`, `weight`, `reps`, `rir`…) no se renombran: romperían las copias.
- Los ejercicios con sufijo (A)/(C) (alternando / conjuntos) son ejercicios distintos a propósito.
- Fechas en formato `YYYY-MM-DD`; las semanas empiezan en lunes.
- Todo texto del usuario que se pinte en HTML pasa por `fnEscapeHtml()`.
- No leer `registro_entrenos.xlsx` ni `mis-datos-excel.json` (datos personales, excluidos de git).

## Fases
1. Base (hecha): catálogo, rutinas, registrar, historial, copias, importación del Excel.
2. Progreso: gráficas por ejercicio y marcas personales.
3. Ayudas en el gimnasio: temporizador de descanso, sugerencia de progresión, aviso de récord.
