// Estado inicial: vacío. Es público (GitHub Pages): nunca poner datos reales.
export const DEFAULT_STATE = {
  version: 1,
  exercises: [],        // { id, name, measure: 'reps' | 'seconds', bodyweight }
  routines: [],         // { id, name, created, days: [{ id, name, slots: [{ id, exerciseIds, sets, repsMin, repsMax, rir, note }] }] }
  activeRoutineId: null,
  sessions: [],         // { id, date, routineId, dayId, dayName, note, created, entries: [{ exerciseId, slotId, note, sets: [{ weight, reps, rir }] }] }
  draft: null,          // entreno en curso o sesión en edición (ver training.js)
};
