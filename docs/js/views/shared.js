// Piezas de presentación comunes a varias vistas
import { MEASURE } from '../store.js';
import { fnFormatWeight, fnEscapeHtml } from '../utils/format.js';

export const fnGetRepsUnit = (oExercise) => (oExercise?.measure === MEASURE.SECONDS ? 's' : 'reps');
export const fnGetWeightLabel = (oExercise) => (oExercise?.bodyweight ? 'Lastre' : 'Peso');

export function fnRenderPageHead(sTitle, sSubtitle = '') {
  const sSubtitleHtml = sSubtitle ? `<p class="muted small">${fnEscapeHtml(sSubtitle)}</p>` : '';
  return `<header class="pagehead"><h1>${fnEscapeHtml(sTitle)}</h1>${sSubtitleHtml}</header>`;
}

// "3 × 8-10 · RIR 2", "3 × 30-40 s" o "3 series"
export function fnFormatTarget(oSlot, oExercise) {
  if (!oSlot) return '';
  const sUnit = oExercise?.measure === MEASURE.SECONDS ? ' s' : '';
  let sReps = '';
  if (oSlot.repsMin != null) {
    const bIsRange = oSlot.repsMax != null && oSlot.repsMax !== oSlot.repsMin;
    sReps = bIsRange ? `${oSlot.repsMin}-${oSlot.repsMax}` : String(oSlot.repsMin);
  }
  const aParts = [sReps ? `${oSlot.sets} × ${sReps}${sUnit}` : `${oSlot.sets} series`];
  if (oSlot.rir) aParts.push(`RIR ${oSlot.rir}`);
  if (oSlot.note) aParts.push(oSlot.note);
  return aParts.join(' · ');
}

// Peso de una serie como texto: "20 kg", "+5 kg" (lastre) o "" (peso corporal sin lastre)
function fnFormatSetWeight(nWeight, oExercise) {
  if (oExercise?.bodyweight) return nWeight ? `+${fnFormatWeight(nWeight)} kg` : '';
  return nWeight == null ? '' : `${fnFormatWeight(nWeight)} kg`;
}

// Resumen de series: "20 kg × 10 · 10 · 9" o, si cambia el peso, "20 kg × 10, 22,5 kg × 8"
export function fnFormatSetsSummary(aSets, oExercise) {
  if (!aSets.length) return '';
  const sUnit = oExercise?.measure === MEASURE.SECONDS ? ' s' : '';
  const bSameWeight = aSets.every((oSet) => oSet.weight === aSets[0].weight);
  if (bSameWeight) {
    const sWeight = fnFormatSetWeight(aSets[0].weight, oExercise);
    const sReps = aSets.map((oSet) => `${oSet.reps}${sUnit}`).join(' · ');
    return sWeight ? `${sWeight} × ${sReps}` : sReps;
  }
  return aSets.map((oSet) => {
    const sWeight = fnFormatSetWeight(oSet.weight, oExercise);
    return sWeight ? `${sWeight} × ${oSet.reps}${sUnit}` : `${oSet.reps}${sUnit}`;
  }).join(', ');
}
