// Copias de seguridad: exportar e importar JSON (también sirve para importar el Excel convertido)
import { fnNormalizeState } from './store.js';
import { oApp, fnPersist } from './appState.js';
import { fnRender } from './router.js';
import { fnGetTodayISO } from './utils/format.js';
import { fnShowToast } from './utils/toast.js';

const URL_REVOKE_DELAY_MS = 1000;

// En móvil abre el menú Compartir; si no está disponible, descarga el archivo
function fnDownloadFile(sFileName, sContent, sMimeType) {
  const oBlob = new Blob([sContent], { type: sMimeType });
  const oFile = new File([oBlob], sFileName, { type: sMimeType });
  if (navigator.canShare && navigator.canShare({ files: [oFile] })) {
    navigator.share({ files: [oFile], title: sFileName }).catch(() => {});
    return;
  }
  const elLink = document.createElement('a');
  elLink.href = URL.createObjectURL(oBlob);
  elLink.download = sFileName;
  document.body.appendChild(elLink); elLink.click(); elLink.remove();
  setTimeout(() => URL.revokeObjectURL(elLink.href), URL_REVOKE_DELAY_MS);
}

function fnExportJSON() {
  fnDownloadFile(`mis-entrenos-copia-${fnGetTodayISO()}.json`, JSON.stringify(oApp.state, null, 2), 'application/json');
}

// Lee el archivo elegido en <input type="file" data-change="import-json">
function fnImportJSON(elFileInput) {
  const oFile = elFileInput.files[0];
  elFileInput.value = ''; // permite volver a elegir el mismo archivo
  if (!oFile) return;
  oFile.text().then((sText) => {
    let oImportedState;
    try {
      oImportedState = fnNormalizeState(JSON.parse(sText));
    } catch {
      return fnShowToast('Ese archivo no es una copia válida');
    }
    const sSummary = `${oImportedState.sessions.length} sesiones, ${oImportedState.routines.length} rutinas y ${oImportedState.exercises.length} ejercicios`;
    if (!confirm(`La copia tiene ${sSummary}. Sustituirá tus datos actuales. ¿Continuar?`)) return;
    oApp.state = oImportedState;
    oApp.editingRoutineId = null;
    oApp.selectedDayId = null;
    fnPersist();
    fnRender();
    fnShowToast('Copia importada');
  });
}

export const oBackupActions = {
  'export-json': fnExportJSON,
};

export const oBackupChanges = {
  'import-json': fnImportJSON,
};
