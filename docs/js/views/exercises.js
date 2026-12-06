// Catálogo de ejercicios (pestaña de la vista Rutinas): nombre, si se mide en reps o segundos y si es con peso corporal
import { MEASURE } from '../store.js';
import { oApp, fnPersist, fnFindExercise } from '../appState.js';
import { fnRender } from '../router.js';
import { fnCountExerciseUsage } from '../training.js';
import { fnCreateExercise, fnSortExercisesByName } from '../exercisePicker.js';
import { fnEscapeHtml } from '../utils/format.js';
import { ICON_PLUS, ICON_X } from '../utils/icons.js';
import { fnShowToast } from '../utils/toast.js';

export function fnRenderExerciseCatalog() {
  const sRows = fnSortExercisesByName(oApp.state.exercises).map(fnRenderExerciseRow).join('');
  return `
    <section>
      <p class="muted small intro">Cambiar el nombre no afecta al historial: las sesiones guardan el ejercicio, no el texto. Con «peso corporal», el peso que apuntas es el lastre.</p>
      <ul class="panel exercises">${sRows || '<li class="muted">Aún no hay ejercicios</li>'}</ul>
      <div class="add-row"><button class="btn ghost wide" data-action="exercise-new">${ICON_PLUS}Nuevo ejercicio</button></div>
    </section>`;
}

function fnRenderExerciseRow(oExercise) {
  const sData = `data-id="${fnEscapeHtml(oExercise.id)}"`;
  const bIsSeconds = oExercise.measure === MEASURE.SECONDS;
  return `
    <li class="exercise-row">
      <div class="exercise-line">
        <input class="in in-text" type="text" data-change="exercise-name" ${sData} value="${fnEscapeHtml(oExercise.name)}" aria-label="Nombre del ejercicio">
        <button class="iconbtn del" data-action="exercise-delete" ${sData} aria-label="Borrar ejercicio">${ICON_X}</button>
      </div>
      <div class="exercise-options">
        <select class="in" data-change="exercise-measure" ${sData} aria-label="Se mide en">
          <option value="${MEASURE.REPS}" ${bIsSeconds ? '' : 'selected'}>Repeticiones</option>
          <option value="${MEASURE.SECONDS}" ${bIsSeconds ? 'selected' : ''}>Segundos</option>
        </select>
        <label class="check-label"><input type="checkbox" data-change="exercise-bodyweight" ${sData} ${oExercise.bodyweight ? 'checked' : ''}> Peso corporal</label>
      </div>
    </li>`;
}

function fnDeleteExercise(elTarget) {
  const oExercise = fnFindExercise(elTarget.dataset.id);
  if (!oExercise) return;
  const oUsage = fnCountExerciseUsage(oApp.state, oExercise.id);
  if (oUsage.sessions || oUsage.routines) {
    return fnShowToast(`No se puede borrar: está en ${oUsage.sessions} sesiones y ${oUsage.routines} rutinas`);
  }
  if (!confirm(`¿Borrar «${oExercise.name}»?`)) return;
  oApp.state.exercises = oApp.state.exercises.filter((oCandidate) => oCandidate.id !== oExercise.id);
  fnPersist();
  fnRender();
}

export const oExercisesViewActions = {
  'exercise-new': () => {
    const sName = prompt('Nombre del ejercicio');
    if (!sName?.trim()) return;
    fnCreateExercise(sName);
    fnRender();
  },
  'exercise-delete': fnDeleteExercise,
};

export const oExercisesViewChanges = {
  'exercise-name': (elField) => {
    const oExercise = fnFindExercise(elField.dataset.id);
    if (oExercise && elField.value.trim()) oExercise.name = elField.value.trim();
    fnPersist();
  },
  'exercise-measure': (elField) => {
    fnFindExercise(elField.dataset.id).measure = elField.value;
    fnPersist();
  },
  'exercise-bodyweight': (elField) => {
    fnFindExercise(elField.dataset.id).bodyweight = elField.checked;
    fnPersist();
  },
};
