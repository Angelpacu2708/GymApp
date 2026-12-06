// Carga, guardado y normalización del estado en localStorage
import { DEFAULT_STATE } from './defaults.js';

// Clave en localStorage. No cambiarla: se perderían los datos guardados en los dispositivos.
const STORAGE_KEY = 'gym.v1';
const STATE_VERSION = 1;

// Valores del campo "measure" de un ejercicio (se guardan así en las copias: no cambiarlos)
export const MEASURE = { REPS: 'reps', SECONDS: 'seconds' };

const fnDeepClone = (oValue) => JSON.parse(JSON.stringify(oValue));
const fnAsArray = (xValue) => (Array.isArray(xValue) ? xValue : []);

export function fnLoadState() {
  try {
    const sStoredState = localStorage.getItem(STORAGE_KEY);
    if (!sStoredState) return fnDeepClone(DEFAULT_STATE);
    return fnNormalizeState(JSON.parse(sStoredState));
  } catch {
    return fnDeepClone(DEFAULT_STATE);
  }
}

export function fnSaveState(oState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(oState));
}

export function fnResetState() {
  localStorage.removeItem(STORAGE_KEY);
  return fnDeepClone(DEFAULT_STATE);
}

const fnNormalizeSlot = (oSlot) => ({ sets: 3, repsMin: null, repsMax: null, rir: '', note: '', ...oSlot, exerciseIds: fnAsArray(oSlot.exerciseIds) });

function fnNormalizeRoutine(oRoutine) {
  const aDays = fnAsArray(oRoutine.days).map((oDay) => ({ ...oDay, slots: fnAsArray(oDay.slots).map(fnNormalizeSlot) }));
  return { created: '', ...oRoutine, days: aDays };
}

function fnNormalizeSession(oSession) {
  const aEntries = fnAsArray(oSession.entries).map((oEntry) => ({ slotId: null, note: '', ...oEntry, sets: fnAsArray(oEntry.sets) }));
  return { routineId: null, dayId: null, dayName: '', note: '', created: '', ...oSession, entries: aEntries };
}

// Rellena campos que falten (copias antiguas o importadas). Lanza error si no es una copia.
export function fnNormalizeState(oState) {
  if (!oState || typeof oState !== 'object' || !Array.isArray(oState.sessions)) throw new Error('Copia no válida');
  const aExercises = fnAsArray(oState.exercises).map((oExercise) => ({ measure: MEASURE.REPS, bodyweight: false, ...oExercise }));
  const aRoutines = fnAsArray(oState.routines).map(fnNormalizeRoutine);
  const bActiveExists = aRoutines.some((oRoutine) => oRoutine.id === oState.activeRoutineId);
  return {
    version: STATE_VERSION,
    exercises: aExercises,
    routines: aRoutines,
    activeRoutineId: bActiveExists ? oState.activeRoutineId : (aRoutines[0]?.id ?? null),
    sessions: oState.sessions.map(fnNormalizeSession),
    draft: oState.draft && typeof oState.draft === 'object' ? oState.draft : null,
  };
}

// Pide al navegador que no borre los datos si falta espacio
export async function fnRequestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      if (!(await navigator.storage.persisted())) await navigator.storage.persist();
    }
  } catch { /* no disponible */ }
}

export const fnCreateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
