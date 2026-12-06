// Vista "ajustes": copias de seguridad, importar el Excel y borrar datos
import { fnResetState } from '../store.js';
import { oApp } from '../appState.js';
import { fnRender } from '../router.js';
import { fnFormatCount } from '../utils/format.js';
import { fnShowToast } from '../utils/toast.js';
import { fnRenderPageHead } from './shared.js';

export function fnRenderSettingsView() {
  const oState = oApp.state;
  return `
    ${fnRenderPageHead('Ajustes')}
    <section>
      <div class="section-head"><h2>Copia de seguridad</h2></div>
      <div class="panel pad">
        <p class="muted small">Tus datos se guardan solo en este dispositivo. Exporta una copia de vez en cuando para no perderlos.</p>
        <button class="btn wide" data-action="export-json">Exportar copia</button>
        <label class="btn ghost wide file-btn">Importar copia
          <input type="file" accept="application/json,.json" data-change="import-json" class="sr"></label>
      </div>
    </section>
    <section>
      <div class="section-head"><h2>Importar desde el Excel</h2></div>
      <div class="panel pad">
        <p class="small">En el ordenador, desde la carpeta <code>GymApp</code>, ejecuta:</p>
        <pre class="code">python tools/excel_to_json.py</pre>
        <p class="small">Se crea <code>mis-datos-excel.json</code>. Pásalo al móvil y elígelo en «Importar copia».</p>
      </div>
    </section>
    <section>
      <div class="section-head"><h2>Datos</h2></div>
      <div class="panel pad">
        <p class="small">${[
          fnFormatCount(oState.sessions.length, 'sesión', 'sesiones'),
          fnFormatCount(oState.routines.length, 'rutina', 'rutinas'),
          fnFormatCount(oState.exercises.length, 'ejercicio', 'ejercicios'),
        ].join(' · ')}</p>
        <button class="btn danger wide" data-action="reset-all">Borrar todos los datos</button>
      </div>
    </section>`;
}

export const oSettingsViewActions = {
  'reset-all': () => {
    if (!confirm('Se borrarán todas las sesiones, rutinas y ejercicios de este dispositivo. ¿Seguro?')) return;
    if (!confirm('No se puede deshacer. ¿Has exportado una copia?')) return;
    oApp.state = fnResetState();
    oApp.editingRoutineId = null;
    oApp.selectedDayId = null;
    fnRender();
    fnShowToast('Datos borrados');
  },
};
