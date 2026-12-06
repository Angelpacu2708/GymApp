// Formateo de números, fechas y texto. Sin estado.

const oWeightFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const oIntegerFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

export const fnFormatWeight = (nWeight) => oWeightFormat.format(nWeight || 0);
export const fnFormatInteger = (nValue) => oIntegerFormat.format(Math.round(nValue || 0));

// ---------- Fechas ('YYYY-MM-DD') ----------

const fnPadTwo = (iNumber) => String(iNumber).padStart(2, '0');

export const fnToISODate = (dDate) => `${dDate.getFullYear()}-${fnPadTwo(dDate.getMonth() + 1)}-${fnPadTwo(dDate.getDate())}`;
export const fnGetTodayISO = () => fnToISODate(new Date());

export function fnParseISODate(sIsoDate) {
  const [iYear, iMonth, iDay] = sIsoDate.split('-').map(Number);
  return new Date(iYear, iMonth - 1, iDay);
}

export function fnAddDays(sIsoDate, iDays) {
  const dDate = fnParseISODate(sIsoDate);
  dDate.setDate(dDate.getDate() + iDays);
  return fnToISODate(dDate);
}

const fnCapitalize = (sText) => sText.charAt(0).toUpperCase() + sText.slice(1);

// "Hoy", "Ayer" o "Lunes, 1 de diciembre"
export function fnFormatDayLabel(sIsoDate) {
  if (sIsoDate === fnGetTodayISO()) return 'Hoy';
  if (sIsoDate === fnAddDays(fnGetTodayISO(), -1)) return 'Ayer';
  return fnCapitalize(fnParseISODate(sIsoDate).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
}

// "1 dic"
export function fnFormatShortDate(sIsoDate) {
  return fnParseISODate(sIsoDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
}

// "Hoy", "Ayer" o "Lun 9 nov"
export function fnFormatShortDayLabel(sIsoDate) {
  const sDayLabel = fnFormatDayLabel(sIsoDate);
  if (sDayLabel === 'Hoy' || sDayLabel === 'Ayer') return sDayLabel;
  const sWeekday = fnParseISODate(sIsoDate).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
  return `${fnCapitalize(sWeekday)} ${fnFormatShortDate(sIsoDate)}`;
}

// "1 serie", "3 series"
export const fnFormatCount = (iCount, sSingular, sPlural) => `${iCount} ${iCount === 1 ? sSingular : sPlural}`;

// ---------- Números escritos por el usuario ----------

// "22,5" o "22.5" -> 22.5. Vacío o inválido -> null.
export function fnParseOptionalNumber(xValue) {
  const sCleanValue = String(xValue ?? '').trim().replace(',', '.');
  if (!sCleanValue) return null;
  const nNumber = Number(sCleanValue);
  return Number.isFinite(nNumber) ? nNumber : null;
}

// Número para mostrar en una casilla: coma decimal y vacío si no hay valor
export const fnFormatNumberInput = (nNumber) => (nNumber == null ? '' : String(Math.round(nNumber * 100) / 100).replace('.', ','));

// ---------- Texto ----------

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const fnEscapeHtml = (sText) => String(sText ?? '').replace(/[&<>"']/g, (sChar) => HTML_ESCAPES[sChar]);

// Para buscar sin distinguir mayúsculas ni tildes
export const fnNormalizeForSearch = (sText) => String(sText ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
