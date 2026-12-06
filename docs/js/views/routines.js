// Vista "rutinas": lista de rutinas (crear, duplicar, activar, borrar) y pestaña del catálogo de ejercicios
import { fnCreateId } from '../store.js';
import { oApp, fnPersist, fnFindRoutine } from '../appState.js';
import { fnRender } from '../router.js';
import { fnEscapeHtml, fnFormatCount } from '../utils/format.js';
import { ICON_PLUS } from '../utils/icons.js';
import { fnShowToast } from '../utils/toast.js';
import { fnRenderPageHead } from './shared.js';
import { fnRenderRoutineEditor } from './routineEditor.js';
import { fnRenderExerciseCatalog } from './exercises.js';

const ROUTINES_TAB = { ROUTINES: 'rutinas', EXERCISES: 'ejercicios' };
const MONTH_YEAR_FORMAT = { month: 'short', year: 'numeric' };

export function fnRenderRoutinesView() {
  const oEditingRoutine = fnFindRoutine(oApp.editingRoutineId);
  if (oEditingRoutine) return fnRenderRoutineEditor(oEditingRoutine);
  const bShowExercises = oApp.routinesTab === ROUTINES_TAB.EXERCISES;
  const sTabs = `
    <div class="seg" role="tablist">
      <button role="tab" class="${bShowExercises ? '' : 'is-on'}" aria-selected="${!bShowExercises}" data-action="routines-tab" data-tab="${ROUTINES_TAB.ROUTINES}">Rutinas</button>
      <button role="tab" class="${bShowExercises ? 'is-on' : ''}" aria-selected="${bShowExercises}" data-action="routines-tab" data-tab="${ROUTINES_TAB.EXERCISES}">Ejercicios</button>
    </div>`;
  const sBody = bShowExercises ? fnRenderExerciseCatalog() : fnRenderRoutineList();
  return fnRenderPageHead('Rutinas') + sTabs + sBody;
}

function fnRenderRoutineList() {
  const aRoutines = [...oApp.state.routines].sort((oRoutineA, oRoutineB) => {
    const iActiveOrder = Number(oRoutineB.id === oApp.state.activeRoutineId) - Number(oRoutineA.id === oApp.state.activeRoutineId);
    return iActiveOrder || oRoutineB.created.localeCompare(oRoutineA.created);
  });
  const sCards = aRoutines.map(fnRenderRoutineCard).join('');
  return `
    <section>
      <p class="muted small intro">Para cambiar de rutina, duplica la actual o crea una nueva y actívala. Las anteriores se quedan archivadas y el historial no se pierde.</p>
      ${sCards || '<div class="empty"><p>Aún no tienes rutinas.</p></div>'}
      <div class="add-row"><button class="btn ghost wide" data-action="routine-new">${ICON_PLUS}Nueva rutina</button></div>
    </section>`;
}

function fnRenderRoutineCard(oRoutine) {
  const bIsActive = oRoutine.id === oApp.state.activeRoutineId;
  const iExerciseCount = oRoutine.days.reduce((iTotal, oDay) => iTotal + oDay.slots.length, 0);
  const sId = fnEscapeHtml(oRoutine.id);
  return `
    <article class="panel pad routine-card ${bIsActive ? 'is-active' : ''}">
      <div class="routine-title">
        <h2>${fnEscapeHtml(oRoutine.name)}</h2>
        ${bIsActive ? '<span class="tag">Activa</span>' : '<span class="tag muted">Archivada</span>'}
      </div>
      <p class="muted small">${oRoutine.days.map((oDay) => fnEscapeHtml(oDay.name)).join(' · ') || 'Sin días'} — ${fnFormatCount(iExerciseCount, 'ejercicio', 'ejercicios')}</p>
      <div class="card-tools">
        <button class="btn small" data-action="routine-edit" data-id="${sId}">Editar</button>
        <button class="btn small ghost" data-action="routine-duplicate" data-id="${sId}">Duplicar</button>
        ${bIsActive ? '' : `<button class="btn small ghost" data-action="routine-activate" data-id="${sId}">Activar</button>`}
        <button class="btn small danger" data-action="routine-delete" data-id="${sId}">Borrar</button>
      </div>
    </article>`;
}

// ---------- Acciones ----------

function fnOpenEditor(sRoutineId) {
  oApp.editingRoutineId = sRoutineId;
  fnRender();
  window.scrollTo(0, 0);
}

function fnAddRoutine(oRoutine) {
  oApp.state.routines.push(oRoutine);
  if (!oApp.state.activeRoutineId) oApp.state.activeRoutineId = oRoutine.id;
  fnPersist();
  fnOpenEditor(oRoutine.id);
}

function fnCreateRoutine() {
  const sDefaultName = `Rutina ${new Date().toLocaleDateString('es-ES', MONTH_YEAR_FORMAT).replace('.', '')}`;
  const sName = prompt('Nombre de la nueva rutina', sDefaultName);
  if (!sName?.trim()) return;
  fnAddRoutine({
    id: fnCreateId(), name: sName.trim(), created: new Date().toISOString(),
    days: [{ id: fnCreateId(), name: 'Día A', slots: [] }],
  });
}

// Copia con ids nuevos: la rutina original y su historial no se tocan
function fnDuplicateRoutine(elTarget) {
  const oSource = fnFindRoutine(elTarget.dataset.id);
  if (!oSource) return;
  const aDays = oSource.days.map((oDay) => ({
    id: fnCreateId(),
    name: oDay.name,
    slots: oDay.slots.map((oSlot) => ({ ...oSlot, id: fnCreateId(), exerciseIds: [...oSlot.exerciseIds] })),
  }));
  fnAddRoutine({ id: fnCreateId(), name: `${oSource.name} (copia)`, created: new Date().toISOString(), days: aDays });
  fnShowToast('Rutina duplicada: cámbiale el nombre y actívala cuando quieras');
}

function fnDeleteRoutine(elTarget) {
  const oRoutine = fnFindRoutine(elTarget.dataset.id);
  if (!oRoutine) return;
  if (!confirm(`¿Borrar la rutina «${oRoutine.name}»? Las sesiones ya registradas se conservan.`)) return;
  oApp.state.routines = oApp.state.routines.filter((oCandidate) => oCandidate.id !== oRoutine.id);
  if (oApp.state.activeRoutineId === oRoutine.id) oApp.state.activeRoutineId = oApp.state.routines[0]?.id ?? null;
  fnPersist();
  fnRender();
}

export const oRoutinesViewActions = {
  'routines-tab': (elTarget) => { oApp.routinesTab = elTarget.dataset.tab; fnRender(); },
  'routine-new': fnCreateRoutine,
  'routine-edit': (elTarget) => fnOpenEditor(elTarget.dataset.id),
  'routine-duplicate': fnDuplicateRoutine,
  'routine-activate': (elTarget) => {
    oApp.state.activeRoutineId = elTarget.dataset.id;
    oApp.selectedDayId = null;
    fnPersist();
    fnRender();
    fnShowToast('Rutina activada');
  },
  'routine-delete': fnDeleteRoutine,
};
