// Hoja inferior (<dialog id="sheet">) compartida: detalle de sesión y selector de ejercicio
const elSheet = document.getElementById('sheet');

export function fnOpenSheet(sHtml) {
  elSheet.innerHTML = sHtml;
  if (!elSheet.open) elSheet.showModal();
}

export function fnCloseSheet() {
  if (elSheet.open) elSheet.close();
}

export const fnGetSheetElement = () => elSheet;

// Cerrar al tocar fuera de la hoja
export function fnBindSheetEvents() {
  elSheet.addEventListener('click', (oEvent) => {
    if (oEvent.target === elSheet) fnCloseSheet();
  });
}

export const oSheetActions = {
  'sheet-close': fnCloseSheet,
};
