// Hoja para elegir un ejercicio del catálogo (o crear uno nuevo con el texto buscado)
import { MEASURE, fnCreateId } from './store.js';
import { oApp, fnPersist } from './appState.js';
import { fnOpenSheet, fnCloseSheet, fnGetSheetElement } from './sheet.js';
import { fnEscapeHtml, fnNormalizeForSearch } from './utils/format.js';

let fnOnPickCallback = null;

// fnOnPick(sExerciseId) se llama al elegir o crear un ejercicio
export function fnOpenExercisePicker(sTitle, fnOnPick) {
  fnOnPickCallback = fnOnPick;
  fnOpenSheet(`
    <div class="sheet">
      <div class="sheet-head">
        <button class="link" data-action="sheet-close">Cancelar</button>
        <h2>${fnEscapeHtml(sTitle)}</h2>
        <span></span>
      </div>
      <label class="fld"><span class="sr">Buscar ejercicio</span>
        <input type="search" placeholder="Buscar o escribir uno nuevo" data-input="picker-search" autocomplete="off">
      </label>
      <ul class="panel picker-list" id="picker-list">${fnRenderPickerList('')}</ul>
    </div>`);
}

export function fnCreateExercise(sName) {
  const oExercise = { id: fnCreateId(), name: sName.trim(), measure: MEASURE.REPS, bodyweight: false };
  oApp.state.exercises.push(oExercise);
  fnPersist();
  return oExercise;
}

export const fnSortExercisesByName = (aExercises) => [...aExercises].sort((oExerciseA, oExerciseB) => oExerciseA.name.localeCompare(oExerciseB.name, 'es'));

function fnRenderPickerList(sQuery) {
  const sNormalizedQuery = fnNormalizeForSearch(sQuery.trim());
  const aMatches = fnSortExercisesByName(oApp.state.exercises)
    .filter((oExercise) => fnNormalizeForSearch(oExercise.name).includes(sNormalizedQuery));
  const bHasExactMatch = aMatches.some((oExercise) => fnNormalizeForSearch(oExercise.name) === sNormalizedQuery);
  const sCreateRow = sQuery.trim() && !bHasExactMatch
    ? `<li><button class="picker-row is-new" data-action="picker-create">Crear «${fnEscapeHtml(sQuery.trim())}»</button></li>`
    : '';
  const sRows = aMatches.map((oExercise) =>
    `<li><button class="picker-row" data-action="picker-pick" data-id="${fnEscapeHtml(oExercise.id)}">${fnEscapeHtml(oExercise.name)}</button></li>`).join('');
  const sEmptyRow = !sRows && !sCreateRow ? '<li class="picker-empty muted small">Escribe el nombre para crear un ejercicio</li>' : '';
  return sCreateRow + sRows + sEmptyRow;
}

function fnGetSearchText() {
  return fnGetSheetElement().querySelector('[data-input="picker-search"]')?.value || '';
}

function fnFinishPick(sExerciseId) {
  const fnCallback = fnOnPickCallback;
  fnOnPickCallback = null;
  fnCloseSheet();
  if (fnCallback) fnCallback(sExerciseId);
}

export const oExercisePickerActions = {
  'picker-pick': (elTarget) => fnFinishPick(elTarget.dataset.id),
  'picker-create': () => fnFinishPick(fnCreateExercise(fnGetSearchText()).id),
};

export const oExercisePickerInputs = {
  'picker-search': (elField) => {
    fnGetSheetElement().querySelector('#picker-list').innerHTML = fnRenderPickerList(elField.value);
  },
};
