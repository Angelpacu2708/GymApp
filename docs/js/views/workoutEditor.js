// Editor del borrador: entreno en curso o sesión del historial que se está editando
import { fnCreateId } from '../store.js';
import { oApp, fnPersist, fnFindExercise, fnGetExerciseName } from '../appState.js';
import { fnRender, fnGoToView } from '../router.js';
import { fnFindLastEntry, fnFindSlot, fnCreateDraftEntry, fnDraftToSession, fnIsDraftFromEarlierDay } from '../training.js';
import { fnOpenExercisePicker } from '../exercisePicker.js';
import {
  fnFormatShortDate, fnFormatShortDayLabel, fnFormatNumberInput, fnParseOptionalNumber, fnGetTodayISO, fnEscapeHtml,
} from '../utils/format.js';
import { ICON_CHECK, ICON_MINUS, ICON_PLUS } from '../utils/icons.js';
import { fnShowToast } from '../utils/toast.js';
import { fnFormatTarget, fnFormatSetsSummary, fnGetRepsUnit, fnGetWeightLabel } from './shared.js';

const WEIGHT_STEP = 2.5;
const NEW_ENTRY_SET_COUNT = 3;

export function fnRenderDraftEditor(oDraft) {
  const bIsEditing = Boolean(oDraft.sessionId);
  const sEntries = oDraft.entries.map((oEntry, iEntry) => fnRenderEntry(oDraft, oEntry, iEntry)).join('');
  return `
    <header class="pagehead">
      <p class="eyebrow">${bIsEditing ? 'Editando sesión' : 'Entreno en curso'}</p>
      <h1>${fnEscapeHtml(oDraft.dayName)}</h1>
      <label class="date-field"><span class="muted small">Fecha</span>
        <input type="date" data-change="draft-date" value="${fnEscapeHtml(oDraft.date)}" required></label>
      ${fnRenderEarlierDayNotice(oDraft)}
    </header>
    ${sEntries}
    <div class="add-row"><button class="btn ghost wide" data-action="draft-add-exercise">${ICON_PLUS}Añadir ejercicio</button></div>
    <section>
      <label class="fld"><span>Nota de la sesión</span>
        <textarea rows="2" data-input="draft-note" placeholder="Cómo te has encontrado, molestias…">${fnEscapeHtml(oDraft.note)}</textarea></label>
      <div class="btn-stack">
        <button class="btn wide" data-action="draft-save">${bIsEditing ? 'Guardar cambios' : 'Terminar y guardar'}</button>
        <button class="btn danger wide" data-action="draft-discard">${bIsEditing ? 'Cancelar edición' : 'Descartar entreno'}</button>
      </div>
    </section>`;
}

// Aviso si el entreno se empezó otro día (y no se eligió esa fecha a mano)
function fnRenderEarlierDayNotice(oDraft) {
  if (oDraft.dateIsManual || !fnIsDraftFromEarlierDay(oDraft, fnGetTodayISO())) return '';
  return `
    <p class="notice small">Este entreno se empezó el ${fnEscapeHtml(fnFormatShortDayLabel(oDraft.date).toLowerCase())}.
      <button class="link small" data-action="draft-date-today">Pasar a hoy</button></p>`;
}

function fnRenderEntry(oDraft, oEntry, iEntry) {
  const oExercise = fnFindExercise(oEntry.exerciseId);
  const oSlot = fnFindSlot(oApp.state.routines, oDraft.routineId, oEntry.slotId);
  const oLast = fnFindLastEntry(oApp.state.sessions, oEntry.exerciseId, oDraft.date, oDraft.sessionId);
  const sTarget = fnFormatTarget(oSlot, oExercise);
  const sSets = oEntry.sets.map((oSet, iSet) => fnRenderSet(oSet, iEntry, iSet, oLast?.entry, oExercise)).join('');
  return `
    <section class="entry">
      <div class="entry-head">
        <h2>${fnEscapeHtml(fnGetExerciseName(oEntry.exerciseId))}</h2>
        ${sTarget ? `<p class="muted small">Objetivo: ${fnEscapeHtml(sTarget)}</p>` : ''}
        ${fnRenderAlternatives(oSlot, oEntry, iEntry)}
        ${fnRenderLastTime(oLast, oExercise)}
      </div>
      <ol class="panel sets">
        <li class="set set-labels" aria-hidden="true"><span></span><span>${fnGetWeightLabel(oExercise)} (kg)</span><span>${fnGetRepsUnit(oExercise)}</span><span>RIR</span><span></span></li>
        ${sSets}
      </ol>
      <div class="entry-tools">
        <button class="link" data-action="draft-add-set" data-entry="${iEntry}">+ Serie</button>
        <button class="link" data-action="draft-remove-set" data-entry="${iEntry}" ${oEntry.sets.length > 1 ? '' : 'disabled'}>− Serie</button>
        <button class="link" data-action="draft-change-exercise" data-entry="${iEntry}">Cambiar</button>
        <button class="link danger-link" data-action="draft-remove-entry" data-entry="${iEntry}">Quitar</button>
      </div>
      <input class="note-input" type="text" data-input="draft-entry-note" data-entry="${iEntry}" value="${fnEscapeHtml(oEntry.note)}" placeholder="Nota del ejercicio" aria-label="Nota del ejercicio">
    </section>`;
}

// Si el hueco de la rutina tiene alternativas, se cambia entre ellas con un toque
function fnRenderAlternatives(oSlot, oEntry, iEntry) {
  if (!oSlot || oSlot.exerciseIds.length < 2) return '';
  const sChips = oSlot.exerciseIds.map((sExerciseId) => {
    const bIsOn = sExerciseId === oEntry.exerciseId;
    return `<button class="chip small ${bIsOn ? 'is-on' : ''}" data-action="draft-swap" data-entry="${iEntry}" data-id="${fnEscapeHtml(sExerciseId)}">${fnEscapeHtml(fnGetExerciseName(sExerciseId))}</button>`;
  }).join('');
  return `<div class="chips-wrap">${sChips}</div>`;
}

function fnRenderLastTime(oLast, oExercise) {
  if (!oLast) return '<p class="last muted small">Primera vez</p>';
  const sNote = oLast.entry.note ? `<span class="last-note">«${fnEscapeHtml(oLast.entry.note)}»</span>` : '';
  return `<p class="last small"><strong>${fnFormatShortDate(oLast.date)}:</strong> ${fnEscapeHtml(fnFormatSetsSummary(oLast.entry.sets, oExercise))}${sNote}</p>`;
}

// Serie de la última vez con el mismo número (o la última si hiciste menos)
function fnGetLastSet(oLastEntry, iSet) {
  const aLastSets = oLastEntry?.sets || [];
  return aLastSets[iSet] || aLastSets[aLastSets.length - 1] || null;
}

function fnRenderSet(oSet, iEntry, iSet, oLastEntry, oExercise) {
  const oLastSet = fnGetLastSet(oLastEntry, iSet);
  const sData = `data-entry="${iEntry}" data-set="${iSet}"`;
  const sWeightPlaceholder = oExercise?.bodyweight ? '0' : fnFormatNumberInput(oLastSet?.weight);
  return `
    <li class="set ${oSet.done ? 'is-done' : ''}">
      <span class="set-num">${iSet + 1}</span>
      <span class="stepper">
        <button class="step" data-action="draft-step" ${sData} data-delta="-${WEIGHT_STEP}" aria-label="Bajar ${WEIGHT_STEP} kg">${ICON_MINUS}</button>
        <input class="in-set" inputmode="decimal" data-input="draft-set" data-field="weight" ${sData} value="${fnFormatNumberInput(oSet.weight)}" placeholder="${sWeightPlaceholder}" aria-label="Peso, serie ${iSet + 1}">
        <button class="step" data-action="draft-step" ${sData} data-delta="${WEIGHT_STEP}" aria-label="Subir ${WEIGHT_STEP} kg">${ICON_PLUS}</button>
      </span>
      <input class="in-set" inputmode="numeric" data-input="draft-set" data-field="reps" ${sData} value="${fnFormatNumberInput(oSet.reps)}" placeholder="${fnFormatNumberInput(oLastSet?.reps)}" aria-label="${fnGetRepsUnit(oExercise)}, serie ${iSet + 1}">
      <input class="in-set" inputmode="numeric" data-input="draft-set" data-field="rir" ${sData} value="${fnFormatNumberInput(oSet.rir)}" placeholder="–" aria-label="RIR, serie ${iSet + 1}">
      <button class="check" data-action="draft-toggle-done" ${sData} aria-pressed="${oSet.done}" aria-label="Serie ${iSet + 1} hecha">${ICON_CHECK}</button>
    </li>`;
}

// ---------- Acciones ----------

const fnGetDraft = () => oApp.state.draft;
const fnGetEntry = (elTarget) => fnGetDraft().entries[Number(elTarget.dataset.entry)];
const fnGetSet = (elTarget) => fnGetEntry(elTarget).sets[Number(elTarget.dataset.set)];

function fnSaveAndRender() {
  fnPersist();
  fnRender();
}

function fnGetLastSetFor(elTarget) {
  const oDraft = fnGetDraft();
  const oEntry = fnGetEntry(elTarget);
  const oLast = fnFindLastEntry(oApp.state.sessions, oEntry.exerciseId, oDraft.date, oDraft.sessionId);
  return fnGetLastSet(oLast?.entry, Number(elTarget.dataset.set));
}

function fnStepWeight(elTarget) {
  const oSet = fnGetSet(elTarget);
  const nBaseWeight = oSet.weight ?? fnGetLastSetFor(elTarget)?.weight ?? 0;
  oSet.weight = Math.max(0, Math.round((nBaseWeight + Number(elTarget.dataset.delta)) * 100) / 100);
  fnSaveAndRender();
}

// Marcar como hecha rellena lo vacío con lo de la última vez (o el mínimo del objetivo)
function fnToggleSetDone(elTarget) {
  const oSet = fnGetSet(elTarget);
  if (oSet.done) {
    Object.assign(oSet, { done: false, reps: null });
    return fnSaveAndRender();
  }
  const oDraft = fnGetDraft();
  const oEntry = fnGetEntry(elTarget);
  const oLastSet = fnGetLastSetFor(elTarget);
  const oSlot = fnFindSlot(oApp.state.routines, oDraft.routineId, oEntry.slotId);
  oSet.reps = oSet.reps ?? oLastSet?.reps ?? oSlot?.repsMin ?? null;
  if (oSet.reps == null) return fnShowToast('Apunta primero las repeticiones');
  const nDefaultWeight = fnFindExercise(oEntry.exerciseId)?.bodyweight ? 0 : null;
  oSet.weight = oSet.weight ?? oLastSet?.weight ?? nDefaultWeight;
  oSet.done = true;
  fnSaveAndRender();
}

function fnReplaceEntryExercise(elTarget, sExerciseId) {
  const oDraft = fnGetDraft();
  const iEntry = Number(elTarget.dataset.entry);
  const oEntry = oDraft.entries[iEntry];
  oDraft.entries[iEntry] = fnCreateDraftEntry(sExerciseId, oEntry.sets.length, oApp.state.sessions, oDraft.date, oEntry.slotId);
  fnSaveAndRender();
}

function fnRemoveEntry(elTarget) {
  const oEntry = fnGetEntry(elTarget);
  const bHasData = oEntry.sets.some((oSet) => oSet.reps != null);
  if (bHasData && !confirm(`¿Quitar ${fnGetExerciseName(oEntry.exerciseId)} y sus series?`)) return;
  fnGetDraft().entries.splice(Number(elTarget.dataset.entry), 1);
  fnSaveAndRender();
}

function fnSaveDraft() {
  const oDraft = fnGetDraft();
  const aSessions = oApp.state.sessions;
  const iExistingIndex = aSessions.findIndex((oSession) => oSession.id === oDraft.sessionId);
  const sCreated = iExistingIndex >= 0 ? aSessions[iExistingIndex].created : new Date().toISOString();
  const oSession = fnDraftToSession(oDraft, oDraft.sessionId || fnCreateId(), sCreated);
  if (!oSession.entries.length) return fnShowToast('No hay ninguna serie apuntada');
  if (iExistingIndex >= 0) aSessions[iExistingIndex] = oSession;
  else aSessions.push(oSession);
  oApp.state.draft = null;
  fnPersist();
  fnGoToView('historial');
  fnShowToast(iExistingIndex >= 0 ? 'Cambios guardados' : 'Entreno guardado');
}

function fnDiscardDraft() {
  const bIsEditing = Boolean(fnGetDraft().sessionId);
  if (!bIsEditing && !confirm('¿Descartar el entreno sin guardarlo?')) return;
  oApp.state.draft = null;
  fnPersist();
  if (bIsEditing) fnGoToView('historial');
  else fnRender();
}

export const oWorkoutEditorActions = {
  'draft-step': fnStepWeight,
  'draft-toggle-done': fnToggleSetDone,
  'draft-add-set': (elTarget) => {
    const aSets = fnGetEntry(elTarget).sets;
    aSets.push({ weight: aSets[aSets.length - 1]?.weight ?? null, reps: null, rir: null, done: false });
    fnSaveAndRender();
  },
  'draft-remove-set': (elTarget) => { fnGetEntry(elTarget).sets.pop(); fnSaveAndRender(); },
  'draft-swap': (elTarget) => fnReplaceEntryExercise(elTarget, elTarget.dataset.id),
  'draft-change-exercise': (elTarget) => fnOpenExercisePicker('Cambiar ejercicio', (sExerciseId) => fnReplaceEntryExercise(elTarget, sExerciseId)),
  'draft-remove-entry': fnRemoveEntry,
  'draft-add-exercise': () => fnOpenExercisePicker('Añadir ejercicio', (sExerciseId) => {
    const oDraft = fnGetDraft();
    oDraft.entries.push(fnCreateDraftEntry(sExerciseId, NEW_ENTRY_SET_COUNT, oApp.state.sessions, oDraft.date));
    fnSaveAndRender();
  }),
  'draft-date-today': () => {
    fnGetDraft().date = fnGetTodayISO();
    fnSaveAndRender();
  },
  'draft-save': fnSaveDraft,
  'draft-discard': fnDiscardDraft,
};

// Al escribir no se redibuja (se perdería el foco): solo se guarda
export const oWorkoutEditorInputs = {
  'draft-set': (elField) => {
    const oSet = fnGetSet(elField);
    oSet[elField.dataset.field] = fnParseOptionalNumber(elField.value);
    if (elField.dataset.field === 'reps') {
      oSet.done = oSet.reps != null;
      const elSetRow = elField.closest('.set');
      elSetRow.classList.toggle('is-done', oSet.done);
      elSetRow.querySelector('.check').setAttribute('aria-pressed', String(oSet.done));
    }
    fnPersist();
  },
  'draft-entry-note': (elField) => { fnGetEntry(elField).note = elField.value; fnPersist(); },
  'draft-note': (elField) => { fnGetDraft().note = elField.value; fnPersist(); },
};

export const oWorkoutEditorChanges = {
  'draft-date': (elField) => {
    if (!elField.value) return;
    Object.assign(fnGetDraft(), { date: elField.value, dateIsManual: true });
    fnSaveAndRender();
  },
};
