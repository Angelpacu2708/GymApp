// Estado compartido por todos los módulos. Es un objeto porque un módulo
// no puede reasignar una variable importada de otro: se cambian sus propiedades.
import { fnLoadState, fnSaveState } from './store.js';

export const oApp = {
  state: fnLoadState(),
  view: 'entreno',
  selectedDayId: null,     // día elegido en la vista Entreno (null = el sugerido)
  routinesTab: 'rutinas',  // pestaña de la vista Rutinas: 'rutinas' o 'ejercicios'
  editingRoutineId: null,  // rutina abierta en el editor
};

export function fnPersist() {
  fnSaveState(oApp.state);
}

export const fnFindExercise = (sExerciseId) => oApp.state.exercises.find((oExercise) => oExercise.id === sExerciseId);
export const fnFindRoutine = (sRoutineId) => oApp.state.routines.find((oRoutine) => oRoutine.id === sRoutineId);
export const fnFindSession = (sSessionId) => oApp.state.sessions.find((oSession) => oSession.id === sSessionId);
export const fnGetActiveRoutine = () => fnFindRoutine(oApp.state.activeRoutineId) || null;

// Nombre del ejercicio aunque se haya borrado del catálogo
export const fnGetExerciseName = (sExerciseId) => fnFindExercise(sExerciseId)?.name || 'Ejercicio borrado';
