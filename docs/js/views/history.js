// Vista "historial": sesiones agrupadas por semana, detalle, editar y borrar
import { oApp, fnPersist, fnFindSession, fnFindExercise, fnGetExerciseName } from '../appState.js';
import { fnRender, fnGoToView } from '../router.js';
import { fnCompareNewestFirst, fnGetWeekStart, fnSummarizeSession, fnCreateDraftFromSession } from '../training.js';
import { fnOpenSheet, fnCloseSheet } from '../sheet.js';
import {
  fnFormatDayLabel, fnFormatShortDayLabel, fnFormatShortDate, fnFormatInteger, fnFormatNumberInput, fnFormatCount, fnEscapeHtml,
} from '../utils/format.js';
import { fnShowToast } from '../utils/toast.js';
import { fnRenderPageHead, fnFormatSetsSummary } from './shared.js';

export function fnRenderHistoryView() {
  const aSessions = [...oApp.state.sessions].sort(fnCompareNewestFirst);
  const sHead = fnRenderPageHead('Historial', aSessions.length ? `${fnFormatCount(aSessions.length, 'entreno registrado', 'entrenos registrados')}` : '');
  if (!aSessions.length) {
    return sHead + '<section class="empty"><p>Aún no hay entrenos. Empieza uno desde Entreno o importa tu Excel en Ajustes.</p></section>';
  }
  return sHead + fnGroupByWeek(aSessions).map(fnRenderWeek).join('');
}

// [{ weekStart, sessions }] manteniendo el orden (más reciente primero)
function fnGroupByWeek(aSortedSessions) {
  const aWeeks = [];
  aSortedSessions.forEach((oSession) => {
    const sWeekStart = fnGetWeekStart(oSession.date);
    const oLastWeek = aWeeks[aWeeks.length - 1];
    if (oLastWeek && oLastWeek.weekStart === sWeekStart) oLastWeek.sessions.push(oSession);
    else aWeeks.push({ weekStart: sWeekStart, sessions: [oSession] });
  });
  return aWeeks;
}

function fnRenderWeek(oWeek) {
  return `
    <section class="week">
      <div class="section-head"><h2>Semana del ${fnFormatShortDate(oWeek.weekStart)}</h2></div>
      <ul class="panel">${oWeek.sessions.map(fnRenderSessionRow).join('')}</ul>
    </section>`;
}

function fnRenderSessionRow(oSession) {
  const oSummary = fnSummarizeSession(oSession, fnFindExercise);
  const sSubtitle = [
    fnFormatShortDayLabel(oSession.date),
    fnFormatCount(oSummary.exerciseCount, 'ejercicio', 'ejercicios'),
    fnFormatCount(oSummary.setCount, 'serie', 'series'),
  ].join(' · ');
  const sBadge = oSession.dayName.replace(/^Día\s+/i, '').slice(0, 2);
  return `
    <li>
      <button class="row-btn" data-action="open-session" data-id="${fnEscapeHtml(oSession.id)}">
        <span class="badge" aria-hidden="true">${fnEscapeHtml(sBadge)}</span>
        <span class="row-text"><span class="row-title">${fnEscapeHtml(oSession.dayName)}</span><span class="row-sub">${fnEscapeHtml(sSubtitle)}</span></span>
        <span class="row-value">${fnFormatInteger(oSummary.volume)} kg</span>
      </button>
    </li>`;
}

// ---------- Detalle (hoja inferior) ----------

function fnRenderSessionDetail(oSession) {
  const sEntries = oSession.entries.map((oEntry) => {
    const oExercise = fnFindExercise(oEntry.exerciseId);
    const sRir = oEntry.sets.some((oSet) => oSet.rir != null)
      ? ` · RIR ${oEntry.sets.map((oSet) => fnFormatNumberInput(oSet.rir) || '–').join('/')}` : '';
    const sNote = oEntry.note ? `<span class="muted small">«${fnEscapeHtml(oEntry.note)}»</span>` : '';
    return `<li><strong>${fnEscapeHtml(fnGetExerciseName(oEntry.exerciseId))}</strong>
      <span>${fnEscapeHtml(fnFormatSetsSummary(oEntry.sets, oExercise))}${sRir}</span>${sNote}</li>`;
  }).join('');
  const sNote = oSession.note ? `<p class="muted">«${fnEscapeHtml(oSession.note)}»</p>` : '';
  return `
    <div class="sheet">
      <div class="sheet-head">
        <button class="link" data-action="sheet-close">Cerrar</button>
        <h2>${fnEscapeHtml(oSession.dayName)}</h2>
        <button class="link strong" data-action="edit-session" data-id="${fnEscapeHtml(oSession.id)}">Editar</button>
      </div>
      <p class="muted">${fnEscapeHtml(fnFormatDayLabel(oSession.date))}</p>
      ${sNote}
      <ul class="panel detail-list">${sEntries}</ul>
      <button class="btn danger wide" data-action="delete-session" data-id="${fnEscapeHtml(oSession.id)}">Borrar sesión</button>
    </div>`;
}

// Editar = cargar la sesión como borrador en la vista Entreno
function fnEditSession(elTarget) {
  const oSession = fnFindSession(elTarget.dataset.id);
  if (!oSession) return;
  if (oApp.state.draft && !confirm('Tienes un entreno sin guardar. Si editas esta sesión se descartará. ¿Continuar?')) return;
  oApp.state.draft = fnCreateDraftFromSession(oSession);
  fnPersist();
  fnCloseSheet();
  fnGoToView('entreno');
}

function fnDeleteSession(elTarget) {
  const oSession = fnFindSession(elTarget.dataset.id);
  if (!oSession || !confirm(`¿Borrar la sesión ${oSession.dayName} del ${fnFormatShortDate(oSession.date)}?`)) return;
  oApp.state.sessions = oApp.state.sessions.filter((oCandidate) => oCandidate.id !== oSession.id);
  fnPersist();
  fnCloseSheet();
  fnRender();
  fnShowToast('Sesión borrada');
}

export const oHistoryViewActions = {
  'open-session': (elTarget) => {
    const oSession = fnFindSession(elTarget.dataset.id);
    if (oSession) fnOpenSheet(fnRenderSessionDetail(oSession));
  },
  'edit-session': fnEditSession,
  'delete-session': fnDeleteSession,
};
