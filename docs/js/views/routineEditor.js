// Editor de una rutina: nombre, días y ejercicios de cada día con su objetivo.
// Días y huecos se identifican por su posición (data-day, data-slot). Se guarda al salir de cada casilla.
import { fnCreateId } from '../store.js';
import { oApp, fnPersist, fnFindRoutine, fnGetExerciseName } from '../appState.js';
import { fnRender } from '../router.js';
import { fnOpenExercisePicker } from '../exercisePicker.js';
import { fnEscapeHtml, fnFormatNumberInput, fnParseOptionalNumber } from '../utils/format.js';
import { ICON_BACK, ICON_UP, ICON_DOWN, ICON_X, ICON_PLUS } from '../utils/icons.js';

const DEFAULT_SLOT = { sets: 3, repsMin: 8, repsMax: 12, rir: '2', note: '' };
const DAY_LETTERS = 'ABCDEFG';

export function fnRenderRoutineEditor(oRoutine) {
  const sDays = oRoutine.days.map((oDay, iDay) => fnRenderDay(oDay, iDay, oRoutine.days.length)).join('');
  return `
    <header class="pagehead">
      <button class="homelink" data-action="routine-close">${ICON_BACK}Rutinas</button>
      <label class="fld"><span>Nombre de la rutina</span>
        <input type="text" data-change="routine-name" value="${fnEscapeHtml(oRoutine.name)}"></label>
    </header>
    ${sDays}
    <div class="add-row"><button class="btn ghost wide" data-action="day-add">${ICON_PLUS}Añadir día</button></div>
    <div class="btn-stack"><button class="btn wide" data-action="routine-close">Listo</button></div>`;
}

function fnRenderMoveButtons(sAction, sData, iIndex, iCount, sLabel) {
  return `
    <button class="iconbtn" data-action="${sAction}" ${sData} data-delta="-1" aria-label="Subir ${sLabel}" ${iIndex === 0 ? 'disabled' : ''}>${ICON_UP}</button>
    <button class="iconbtn" data-action="${sAction}" ${sData} data-delta="1" aria-label="Bajar ${sLabel}" ${iIndex === iCount - 1 ? 'disabled' : ''}>${ICON_DOWN}</button>`;
}

function fnRenderDay(oDay, iDay, iDayCount) {
  const sData = `data-day="${iDay}"`;
  const sSlots = oDay.slots.map((oSlot, iSlot) => fnRenderSlot(oSlot, iDay, iSlot, oDay.slots.length)).join('');
  return `
    <section class="day-block">
      <div class="day-head">
        <input class="in in-title" type="text" data-change="day-name" ${sData} value="${fnEscapeHtml(oDay.name)}" aria-label="Nombre del día">
        ${fnRenderMoveButtons('day-move', sData, iDay, iDayCount, 'día')}
        <button class="iconbtn del" data-action="day-delete" ${sData} aria-label="Borrar día">${ICON_X}</button>
      </div>
      <ul class="panel slots">${sSlots || '<li class="muted small slot-empty">Sin ejercicios todavía</li>'}</ul>
      <button class="link add-row" data-action="slot-add" ${sData}>+ Añadir ejercicio</button>
    </section>`;
}

function fnRenderSlot(oSlot, iDay, iSlot, iSlotCount) {
  const sData = `data-day="${iDay}" data-slot="${iSlot}"`;
  const bHasAlternatives = oSlot.exerciseIds.length > 1;
  const sNames = oSlot.exerciseIds.map((sExerciseId) => {
    const sRemove = bHasAlternatives
      ? `<button class="chip-x" data-action="slot-remove-alt" ${sData} data-id="${fnEscapeHtml(sExerciseId)}" aria-label="Quitar alternativa">${ICON_X}</button>` : '';
    return `<span class="chip small">${fnEscapeHtml(fnGetExerciseName(sExerciseId))}${sRemove}</span>`;
  }).join('');
  const fnField = (sField, sLabel, sMode, xValue) =>
    `<input class="in in-small" type="text" inputmode="${sMode}" data-change="slot-field" data-field="${sField}" ${sData} value="${fnEscapeHtml(xValue)}" aria-label="${sLabel}">`;
  return `
    <li class="slot">
      <div class="slot-head">
        <div class="chips-wrap">${sNames}</div>
        ${fnRenderMoveButtons('slot-move', sData, iSlot, iSlotCount, 'ejercicio')}
        <button class="iconbtn del" data-action="slot-delete" ${sData} aria-label="Quitar ejercicio">${ICON_X}</button>
      </div>
      <div class="slot-fields">
        <span>${fnField('sets', 'Series', 'numeric', oSlot.sets)} series ×</span>
        <span>${fnField('repsMin', 'Repeticiones mínimas', 'numeric', fnFormatNumberInput(oSlot.repsMin))}–${fnField('repsMax', 'Repeticiones máximas', 'numeric', fnFormatNumberInput(oSlot.repsMax))}</span>
        <span>RIR ${fnField('rir', 'RIR', 'text', oSlot.rir)}</span>
      </div>
      <input class="note-input" type="text" data-change="slot-field" data-field="note" ${sData} value="${fnEscapeHtml(oSlot.note)}" placeholder="Nota (opcional)" aria-label="Nota">
      <button class="link small" data-action="slot-add-alt" ${sData}>+ Alternativa</button>
    </li>`;
}

// ---------- Acciones ----------

const fnGetRoutine = () => fnFindRoutine(oApp.editingRoutineId);
const fnGetDay = (elTarget) => fnGetRoutine().days[Number(elTarget.dataset.day)];
const fnGetSlot = (elTarget) => fnGetDay(elTarget).slots[Number(elTarget.dataset.slot)];

function fnSaveAndRender() {
  fnPersist();
  fnRender();
}

function fnMoveItem(aItems, iIndex, iDelta) {
  const iNewIndex = iIndex + iDelta;
  if (iNewIndex < 0 || iNewIndex >= aItems.length) return;
  [aItems[iIndex], aItems[iNewIndex]] = [aItems[iNewIndex], aItems[iIndex]];
}

function fnAddDay() {
  const aDays = fnGetRoutine().days;
  const sLetter = DAY_LETTERS[aDays.length] || String(aDays.length + 1);
  aDays.push({ id: fnCreateId(), name: `Día ${sLetter}`, slots: [] });
  fnSaveAndRender();
}

function fnDeleteDay(elTarget) {
  const oDay = fnGetDay(elTarget);
  if (oDay.slots.length && !confirm(`¿Borrar «${oDay.name}» y sus ejercicios de la rutina?`)) return;
  fnGetRoutine().days.splice(Number(elTarget.dataset.day), 1);
  fnSaveAndRender();
}

export const oRoutineEditorActions = {
  'routine-close': () => { oApp.editingRoutineId = null; fnRender(); window.scrollTo(0, 0); },
  'day-add': fnAddDay,
  'day-delete': fnDeleteDay,
  'day-move': (elTarget) => {
    fnMoveItem(fnGetRoutine().days, Number(elTarget.dataset.day), Number(elTarget.dataset.delta));
    fnSaveAndRender();
  },
  'slot-add': (elTarget) => fnOpenExercisePicker('Añadir ejercicio', (sExerciseId) => {
    fnGetDay(elTarget).slots.push({ id: fnCreateId(), ...DEFAULT_SLOT, exerciseIds: [sExerciseId] });
    fnSaveAndRender();
  }),
  'slot-add-alt': (elTarget) => fnOpenExercisePicker('Añadir alternativa', (sExerciseId) => {
    const oSlot = fnGetSlot(elTarget);
    if (!oSlot.exerciseIds.includes(sExerciseId)) oSlot.exerciseIds.push(sExerciseId);
    fnSaveAndRender();
  }),
  'slot-remove-alt': (elTarget) => {
    const oSlot = fnGetSlot(elTarget);
    oSlot.exerciseIds = oSlot.exerciseIds.filter((sExerciseId) => sExerciseId !== elTarget.dataset.id);
    fnSaveAndRender();
  },
  'slot-delete': (elTarget) => {
    fnGetDay(elTarget).slots.splice(Number(elTarget.dataset.slot), 1);
    fnSaveAndRender();
  },
  'slot-move': (elTarget) => {
    fnMoveItem(fnGetDay(elTarget).slots, Number(elTarget.dataset.slot), Number(elTarget.dataset.delta));
    fnSaveAndRender();
  },
};

const NUMBER_FIELDS = ['sets', 'repsMin', 'repsMax'];

export const oRoutineEditorChanges = {
  'routine-name': (elField) => {
    if (elField.value.trim()) fnGetRoutine().name = elField.value.trim();
    fnPersist();
  },
  'day-name': (elField) => {
    if (elField.value.trim()) fnGetDay(elField).name = elField.value.trim();
    fnPersist();
  },
  'slot-field': (elField) => {
    const oSlot = fnGetSlot(elField);
    const sField = elField.dataset.field;
    if (!NUMBER_FIELDS.includes(sField)) oSlot[sField] = elField.value.trim();
    else if (sField === 'sets') oSlot.sets = Math.max(1, Math.round(fnParseOptionalNumber(elField.value) || 1));
    else oSlot[sField] = fnParseOptionalNumber(elField.value);
    fnPersist();
  },
};
