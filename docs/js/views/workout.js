// Vista "entreno": estado de la semana, elegir día y empezar. Si hay un entreno en curso, muestra el editor.
import { oApp, fnPersist, fnGetActiveRoutine, fnFindExercise, fnGetExerciseName } from '../appState.js';
import { fnRender } from '../router.js';
import {
  fnGetWeekStart, fnGetWeekSessions, fnGetDoneDayIds, fnSuggestDay, fnCreateDraftFromDay, fnCreateFreeDraft,
  fnShouldMoveDraftToToday,
} from '../training.js';
import { fnGetTodayISO, fnFormatShortDate, fnFormatCount, fnEscapeHtml } from '../utils/format.js';
import { ICON_CHECK } from '../utils/icons.js';
import { fnRenderPageHead, fnFormatTarget } from './shared.js';
import { fnRenderDraftEditor } from './workoutEditor.js';

export function fnRenderWorkoutView() {
  if (oApp.state.draft) {
    fnMoveStaleDraftToToday(oApp.state.draft);
    return fnRenderDraftEditor(oApp.state.draft);
  }
  const sWeekStart = fnGetWeekStart(fnGetTodayISO());
  const aWeekSessions = fnGetWeekSessions(oApp.state.sessions, sWeekStart);
  const sHead = fnRenderPageHead('Entreno', `Semana del ${fnFormatShortDate(sWeekStart)} · ${fnFormatSessionCount(aWeekSessions.length)}`);
  const oRoutine = fnGetActiveRoutine();
  if (!oRoutine || !oRoutine.days.length) return sHead + fnRenderNoRoutine();
  const oDoneDayIds = fnGetDoneDayIds(aWeekSessions, oRoutine.id);
  const oSelectedDay = oRoutine.days.find((oDay) => oDay.id === oApp.selectedDayId) || fnSuggestDay(oRoutine, oDoneDayIds);
  return sHead + fnRenderDayPicker(oRoutine, oDoneDayIds, oSelectedDay) + fnRenderDayPreview(oSelectedDay);
}

function fnMoveStaleDraftToToday(oDraft) {
  const sToday = fnGetTodayISO();
  if (!fnShouldMoveDraftToToday(oDraft, sToday)) return;
  oDraft.date = sToday;
  fnPersist();
}

function fnFormatSessionCount(iCount) {
  return iCount ? fnFormatCount(iCount, 'entreno', 'entrenos') : 'sin entrenos aún';
}

function fnRenderNoRoutine() {
  return `
    <section class="empty">
      <p>No tienes ninguna rutina activa. Crea una o importa tu Excel desde Ajustes.</p>
      <button class="btn" data-view-go="rutinas">Ir a Rutinas</button>
      <button class="link" data-action="start-free">Empezar una sesión libre</button>
    </section>`;
}

function fnRenderDayPicker(oRoutine, oDoneDayIds, oSelectedDay) {
  const sChips = oRoutine.days.map((oDay) => {
    const bIsDone = oDoneDayIds.has(oDay.id);
    const sClasses = ['chip', oDay.id === oSelectedDay.id ? 'is-on' : '', bIsDone ? 'is-done' : ''].join(' ');
    const sLabel = bIsDone ? `${oDay.name}, hecho esta semana` : oDay.name;
    return `<button class="${sClasses}" data-action="select-day" data-id="${fnEscapeHtml(oDay.id)}" aria-label="${fnEscapeHtml(sLabel)}">${bIsDone ? ICON_CHECK : ''}${fnEscapeHtml(oDay.name)}</button>`;
  }).join('');
  return `
    <section>
      <div class="section-head"><h2>${fnEscapeHtml(oRoutine.name)}</h2><span class="muted small">${oDoneDayIds.size} de ${oRoutine.days.length} hechos</span></div>
      <div class="chips-row">${sChips}</div>
    </section>`;
}

function fnRenderDayPreview(oDay) {
  const sRows = oDay.slots.map((oSlot) => {
    const sNames = oSlot.exerciseIds.map(fnGetExerciseName).join(' / ');
    const sTarget = fnFormatTarget(oSlot, fnFindExercise(oSlot.exerciseIds[0]));
    return `<li><span>${fnEscapeHtml(sNames || 'Sin ejercicio')}</span><span class="muted small">${fnEscapeHtml(sTarget)}</span></li>`;
  }).join('');
  return `
    <section>
      <ul class="panel preview">${sRows || '<li class="muted">Este día no tiene ejercicios</li>'}</ul>
      <div class="btn-stack">
        <button class="btn wide" data-action="start-day" data-id="${fnEscapeHtml(oDay.id)}">Empezar ${fnEscapeHtml(oDay.name)}</button>
        <button class="link" data-action="start-free">Sesión libre (sin rutina)</button>
      </div>
    </section>`;
}

function fnStartDraft(oDraft) {
  oApp.state.draft = oDraft;
  oApp.selectedDayId = null;
  fnPersist();
  fnRender();
  window.scrollTo(0, 0);
}

export const oWorkoutViewActions = {
  'select-day': (elTarget) => { oApp.selectedDayId = elTarget.dataset.id; fnRender(); },
  'start-day': (elTarget) => {
    const oRoutine = fnGetActiveRoutine();
    const oDay = oRoutine.days.find((oCandidate) => oCandidate.id === elTarget.dataset.id);
    fnStartDraft(fnCreateDraftFromDay(oRoutine, oDay, oApp.state.sessions, fnGetTodayISO()));
  },
  'start-free': () => fnStartDraft(fnCreateFreeDraft(fnGetTodayISO())),
};
