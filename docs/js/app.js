// Punto de entrada: registra las vistas, reparte los eventos y arranca la app.
import { fnRequestPersistence } from './store.js';
import { fnGoToView, fnRegisterViews } from './router.js';
import { fnBindSheetEvents, oSheetActions } from './sheet.js';
import { oExercisePickerActions, oExercisePickerInputs } from './exercisePicker.js';
import { oBackupActions, oBackupChanges } from './backup.js';
import { fnRenderWorkoutView, oWorkoutViewActions } from './views/workout.js';
import { oWorkoutEditorActions, oWorkoutEditorInputs, oWorkoutEditorChanges } from './views/workoutEditor.js';
import { fnRenderHistoryView, oHistoryViewActions } from './views/history.js';
import { fnRenderRoutinesView, oRoutinesViewActions } from './views/routines.js';
import { oRoutineEditorActions, oRoutineEditorChanges } from './views/routineEditor.js';
import { oExercisesViewActions, oExercisesViewChanges } from './views/exercises.js';
import { fnRenderSettingsView, oSettingsViewActions } from './views/settings.js';

// Las claves son los nombres de vista que se ven en la URL (#historial…) y en data-view
fnRegisterViews({
  entreno: fnRenderWorkoutView,
  historial: fnRenderHistoryView,
  rutinas: fnRenderRoutinesView,
  ajustes: fnRenderSettingsView,
});

// Manejadores (elemento, evento) => void, por tipo de evento:
// clic -> data-action, input (cada tecla) -> data-input, change (al salir de la casilla) -> data-change
const oClickActions = {
  ...oSheetActions,
  ...oExercisePickerActions,
  ...oBackupActions,
  ...oWorkoutViewActions,
  ...oWorkoutEditorActions,
  ...oHistoryViewActions,
  ...oRoutinesViewActions,
  ...oRoutineEditorActions,
  ...oExercisesViewActions,
  ...oSettingsViewActions,
};
const oInputActions = { ...oExercisePickerInputs, ...oWorkoutEditorInputs };
const oChangeActions = { ...oBackupChanges, ...oWorkoutEditorChanges, ...oRoutineEditorChanges, ...oExercisesViewChanges };

function fnDispatch(oHandlers, sName, elTarget, oEvent) {
  if (sName && Object.prototype.hasOwnProperty.call(oHandlers, sName)) oHandlers[sName](elTarget, oEvent);
}

// ---------- Eventos ----------
document.addEventListener('click', (oEvent) => {
  const elGoButton = oEvent.target.closest('[data-view-go]');
  if (elGoButton) return fnGoToView(elGoButton.dataset.viewGo);
  const elTarget = oEvent.target.closest('[data-view], [data-action]');
  if (!elTarget || elTarget.disabled) return;
  if (elTarget.dataset.view && elTarget.classList.contains('tab')) return fnGoToView(elTarget.dataset.view);
  fnDispatch(oClickActions, elTarget.dataset.action, elTarget, oEvent);
});

document.addEventListener('input', (oEvent) => fnDispatch(oInputActions, oEvent.target.dataset?.input, oEvent.target, oEvent));
document.addEventListener('change', (oEvent) => fnDispatch(oChangeActions, oEvent.target.dataset?.change, oEvent.target, oEvent));

fnBindSheetEvents();

// ---------- Arranque ----------
fnGoToView(location.hash.slice(1));
fnRequestPersistence();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
