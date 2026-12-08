// Lógica de entrenamiento: funciones puras, sin DOM ni almacenamiento.
//
// Un "borrador" (draft) es el entreno en curso o una sesión que se está editando:
// { sessionId (null si es nueva), date, routineId, dayId, dayName, note,
//   entries: [{ exerciseId, slotId, note, sets: [{ weight, reps, rir, done }] }] }
// Al guardarlo se convierte en sesión con fnDraftToSession.
import { MEASURE } from './store.js';
import { fnAddDays, fnParseISODate } from './utils/format.js';

export const FREE_SESSION_NAME = 'Sesión libre';
const DEFAULT_SET_COUNT = 3;

// ---------- Semanas ----------

// Lunes de la semana de la fecha
export function fnGetWeekStart(sIsoDate) {
  const iDaysSinceMonday = (fnParseISODate(sIsoDate).getDay() + 6) % 7;
  return fnAddDays(sIsoDate, -iDaysSinceMonday);
}

export function fnGetWeekSessions(aSessions, sWeekStart) {
  const sNextWeekStart = fnAddDays(sWeekStart, 7);
  return aSessions.filter((oSession) => oSession.date >= sWeekStart && oSession.date < sNextWeekStart);
}

// Ids de los días de la rutina ya hechos en esas sesiones
export function fnGetDoneDayIds(aWeekSessions, sRoutineId) {
  return new Set(aWeekSessions.filter((oSession) => oSession.routineId === sRoutineId).map((oSession) => oSession.dayId));
}

// Primer día de la rutina que falta esta semana (o el primero si ya están todos)
export function fnSuggestDay(oRoutine, oDoneDayIds) {
  return oRoutine.days.find((oDay) => !oDoneDayIds.has(oDay.id)) || oRoutine.days[0] || null;
}

// ---------- Sesiones ----------

// Para .sort(): más recientes primero (por fecha y, dentro del día, por creación)
export function fnCompareNewestFirst(oSessionA, oSessionB) {
  return (oSessionB.date + oSessionB.created).localeCompare(oSessionA.date + oSessionA.created);
}

// Última vez que se hizo el ejercicio hasta esa fecha, sin contar la sesión excluida
export function fnFindLastEntry(aSessions, sExerciseId, sUntilDate, sExcludedSessionId = null) {
  const aCandidates = aSessions
    .filter((oSession) => oSession.id !== sExcludedSessionId && oSession.date <= sUntilDate)
    .sort(fnCompareNewestFirst);
  for (const oSession of aCandidates) {
    const oEntry = oSession.entries.find((oSessionEntry) => oSessionEntry.exerciseId === sExerciseId);
    if (oEntry) return { date: oSession.date, entry: oEntry };
  }
  return null;
}

// Volumen = peso × repeticiones. Los ejercicios por tiempo no suman volumen.
export function fnGetSetVolume(oSet, oExercise) {
  if (!oExercise || oExercise.measure !== MEASURE.REPS) return 0;
  return (oSet.weight || 0) * (oSet.reps || 0);
}

export function fnSummarizeSession(oSession, fnGetExercise) {
  let iSetCount = 0;
  let nVolume = 0;
  oSession.entries.forEach((oEntry) => {
    const oExercise = fnGetExercise(oEntry.exerciseId);
    oEntry.sets.forEach((oSet) => {
      iSetCount++;
      nVolume += fnGetSetVolume(oSet, oExercise);
    });
  });
  return { exerciseCount: oSession.entries.length, setCount: iSetCount, volume: nVolume };
}

export function fnFindSlot(aRoutines, sRoutineId, sSlotId) {
  if (!sSlotId) return null;
  const oRoutine = aRoutines.find((oCandidate) => oCandidate.id === sRoutineId);
  for (const oDay of oRoutine?.days || []) {
    const oSlot = oDay.slots.find((oCandidate) => oCandidate.id === sSlotId);
    if (oSlot) return oSlot;
  }
  return null;
}

// Cuántas sesiones y rutinas usan el ejercicio
export function fnCountExerciseUsage(oState, sExerciseId) {
  const iSessionCount = oState.sessions.filter((oSession) => oSession.entries.some((oEntry) => oEntry.exerciseId === sExerciseId)).length;
  const iRoutineCount = oState.routines.filter((oRoutine) =>
    oRoutine.days.some((oDay) => oDay.slots.some((oSlot) => oSlot.exerciseIds.includes(sExerciseId)))).length;
  return { sessions: iSessionCount, routines: iRoutineCount };
}

// ---------- Borradores ----------

// Series nuevas con el peso de la última vez (las repeticiones se apuntan al hacerlas)
function fnCreateDraftSets(iSetCount, oLastEntry) {
  const aLastSets = oLastEntry?.sets || [];
  return Array.from({ length: Math.max(iSetCount || DEFAULT_SET_COUNT, 1) }, (xUnused, i) => ({
    weight: (aLastSets[i] || aLastSets[aLastSets.length - 1])?.weight ?? null,
    reps: null,
    rir: null,
    done: false,
  }));
}

export function fnCreateDraftEntry(sExerciseId, iSetCount, aSessions, sDate, sSlotId = null) {
  const oLast = fnFindLastEntry(aSessions, sExerciseId, sDate);
  return { exerciseId: sExerciseId, slotId: sSlotId, note: '', sets: fnCreateDraftSets(iSetCount, oLast?.entry) };
}

export function fnCreateDraftFromDay(oRoutine, oDay, aSessions, sDate) {
  const aEntries = oDay.slots
    .filter((oSlot) => oSlot.exerciseIds.length)
    .map((oSlot) => fnCreateDraftEntry(oSlot.exerciseIds[0], oSlot.sets, aSessions, sDate, oSlot.id));
  return { sessionId: null, date: sDate, routineId: oRoutine.id, dayId: oDay.id, dayName: oDay.name, note: '', entries: aEntries };
}

export function fnCreateFreeDraft(sDate) {
  return { sessionId: null, date: sDate, routineId: null, dayId: null, dayName: FREE_SESSION_NAME, note: '', entries: [] };
}

export function fnCreateDraftFromSession(oSession) {
  const aEntries = oSession.entries.map((oEntry) => ({
    exerciseId: oEntry.exerciseId,
    slotId: oEntry.slotId,
    note: oEntry.note,
    sets: oEntry.sets.map((oSet) => ({ ...oSet, done: true })),
  }));
  return {
    sessionId: oSession.id, date: oSession.date, routineId: oSession.routineId, dayId: oSession.dayId,
    dayName: oSession.dayName, note: oSession.note, entries: aEntries,
  };
}

// Entreno nuevo empezado un día anterior (las sesiones en edición conservan su fecha)
export const fnIsDraftFromEarlierDay = (oDraft, sToday) => !oDraft.sessionId && oDraft.date < sToday;
export const fnHasLoggedSets = (oDraft) => oDraft.entries.some((oEntry) => oEntry.sets.some((oSet) => oSet.reps != null));

// Un borrador que se dejó abierto sin apuntar nada pasa a hoy, salvo que la fecha se eligiera a mano
export function fnShouldMoveDraftToToday(oDraft, sToday) {
  return fnIsDraftFromEarlierDay(oDraft, sToday) && !oDraft.dateIsManual && !fnHasLoggedSets(oDraft);
}

// Solo se guardan las series con repeticiones (o segundos) apuntadas
export function fnDraftToSession(oDraft, sSessionId, sCreated) {
  const aEntries = oDraft.entries
    .map((oEntry) => ({
      exerciseId: oEntry.exerciseId,
      slotId: oEntry.slotId,
      note: (oEntry.note || '').trim(),
      sets: oEntry.sets.filter((oSet) => oSet.reps != null).map((oSet) => ({ weight: oSet.weight, reps: oSet.reps, rir: oSet.rir })),
    }))
    .filter((oEntry) => oEntry.sets.length);
  return {
    id: sSessionId, date: oDraft.date, routineId: oDraft.routineId, dayId: oDraft.dayId,
    dayName: oDraft.dayName, note: (oDraft.note || '').trim(), created: sCreated, entries: aEntries,
  };
}
