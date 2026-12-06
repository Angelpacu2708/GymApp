"""Convierte registro_entrenos.xlsx en una copia de seguridad que la app puede importar.

Uso (desde la carpeta GymApp):
    python tools/excel_to_json.py [registro_entrenos.xlsx] [mis-datos-excel.json]

Después, en la app: Ajustes > Importar copia > elegir mis-datos-excel.json.
Solo usa la librería estándar (lee el .xlsx como zip de XML).
"""
import datetime
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

XML_NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
REGISTER_SHEET_PATH = 'xl/worksheets/sheet2.xml'  # pestaña "Registro"
FIRST_MONDAY = datetime.date(2026, 10, 19)       # lunes de la semana 1
DAY_OFFSETS = {'C': 0, 'A': 2, 'B': 5}           # C lunes, A miércoles, B sábado
DAY_ORDER = ['C', 'A', 'B']
ROUTINE_ID = 'r-oct-2026'
ROUTINE_NAME = 'Rutina oct-2026'
SET_COLUMNS = ['G', 'H', 'I', 'J']
EXCEL_EPOCH = datetime.date(1899, 12, 30)


def read_shared_strings(o_zip):
    if 'xl/sharedStrings.xml' not in o_zip.namelist():
        return []
    o_root = ET.fromstring(o_zip.read('xl/sharedStrings.xml'))
    return [''.join(o_text.text or '' for o_text in o_item.iter(XML_NS + 't')) for o_item in o_root.findall(XML_NS + 'si')]


def read_rows(s_path):
    """Devuelve cada fila como diccionario {letra de columna: texto}."""
    with zipfile.ZipFile(s_path) as o_zip:
        a_shared = read_shared_strings(o_zip)
        o_root = ET.fromstring(o_zip.read(REGISTER_SHEET_PATH))
    a_rows = []
    for o_row in o_root.iter(XML_NS + 'row'):
        o_values = {}
        for o_cell in o_row.findall(XML_NS + 'c'):
            o_value = o_cell.find(XML_NS + 'v')
            s_value = o_value.text if o_value is not None else ''
            if o_cell.get('t') == 's':
                s_value = a_shared[int(s_value)]
            s_column = ''.join(s_char for s_char in o_cell.get('r') if s_char.isalpha())
            o_values[s_column] = (s_value or '').strip()
        a_rows.append(o_values)
    return a_rows[1:]  # sin cabecera


def parse_number(s_value):
    try:
        n_value = float(s_value.replace(',', '.'))
    except (ValueError, AttributeError):
        return None
    if n_value != n_value:  # NaN
        return None
    return int(n_value) if n_value.is_integer() else n_value


def parse_date(s_value, i_week, s_day):
    """Usa la fecha de la celda si existe; si no, la deduce de la semana y el día."""
    n_serial = parse_number(s_value)
    if n_serial:
        return (EXCEL_EPOCH + datetime.timedelta(days=int(n_serial))).isoformat()
    o_match = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', s_value or '')
    if o_match:
        return datetime.date(int(o_match[3]), int(o_match[2]), int(o_match[1])).isoformat()
    return (FIRST_MONDAY + datetime.timedelta(days=(i_week - 1) * 7 + DAY_OFFSETS.get(s_day, 0))).isoformat()


def parse_target(s_target):
    """'3 x 8-10 · RIR 2 (nota)' -> series, reps mínimas y máximas, RIR y nota."""
    o_slot = {'sets': 3, 'repsMin': None, 'repsMax': None, 'rir': '', 'note': ''}
    o_sets_match = re.match(r'\s*(\d+)(?:-(\d+))?\s*(?:x\s*(\d+)(?:-(\d+))?)?', s_target)
    if o_sets_match:
        o_slot['sets'] = int(o_sets_match[2] or o_sets_match[1])
        if o_sets_match[3]:
            o_slot['repsMin'] = int(o_sets_match[3])
            o_slot['repsMax'] = int(o_sets_match[4] or o_sets_match[3])
    o_rir_match = re.search(r'RIR\s*([\d-]+)', s_target)
    if o_rir_match:
        o_slot['rir'] = o_rir_match[1]
    s_rest = s_target[o_sets_match.end():] if o_sets_match else s_target
    s_rest = re.sub(r'·?\s*RIR\s*[\d-]+', '', s_rest)
    s_rest = re.sub(r'^\s*(series|s)\b|anota segundos', '', s_rest)  # la unidad ya la da el ejercicio
    o_slot['note'] = s_rest.strip(' ·()').replace('(', '').replace(')', '').strip()
    return o_slot


def build_state(a_rows):
    o_exercises = {}   # nombre -> ejercicio
    o_slots = {s_day: [] for s_day in DAY_ORDER}
    o_sessions = {}    # (semana, día) -> sesión
    o_weights = {}     # nombre -> pesos registrados (para detectar peso corporal)

    for o_row in a_rows:
        s_day, s_name, s_target = o_row.get('C', ''), o_row.get('D', ''), o_row.get('E', '')
        i_week = int(parse_number(o_row.get('A', '')) or 0)
        if not s_name or s_day not in DAY_ORDER or not i_week:
            continue
        if s_name not in o_exercises:
            o_exercises[s_name] = {
                'id': f'ex-{len(o_exercises) + 1}',
                'name': s_name,
                'measure': 'seconds' if 'anota segundos' in s_target else 'reps',
                'bodyweight': 'lastre' in s_target,
            }
        s_exercise_id = o_exercises[s_name]['id']
        if all(s_exercise_id not in o_slot['exerciseIds'] for o_slot in o_slots[s_day]):
            o_slot = parse_target(s_target)
            o_slot.update({'id': f'slot-{s_day}-{len(o_slots[s_day]) + 1}', 'exerciseIds': [s_exercise_id]})
            o_slots[s_day].append(o_slot)

        a_reps = [parse_number(o_row.get(s_column, '')) for s_column in SET_COLUMNS]
        a_reps = [n_reps for n_reps in a_reps if n_reps is not None]
        if not a_reps:
            continue  # ejercicio no hecho esa semana
        n_weight = parse_number(o_row.get('F', ''))
        o_weights.setdefault(s_name, []).append(n_weight or 0)
        n_rir = parse_number(o_row.get('M', ''))
        a_sets = [{'weight': n_weight, 'reps': n_reps, 'rir': None} for n_reps in a_reps]
        a_sets[-1]['rir'] = n_rir
        o_session = o_sessions.setdefault((i_week, s_day), {
            'id': f's-{i_week}-{s_day}',
            'date': parse_date(o_row.get('B', ''), i_week, s_day),
            'routineId': ROUTINE_ID,
            'dayId': f'day-{s_day}',
            'dayName': f'Día {s_day}',
            'note': '',
            'created': '',
            'entries': [],
        })
        o_session['entries'].append({
            'exerciseId': s_exercise_id,
            'slotId': next(o_slot['id'] for o_slot in o_slots[s_day] if s_exercise_id in o_slot['exerciseIds']),
            'note': o_row.get('N', ''),
            'sets': a_sets,
        })

    for s_name, a_weights in o_weights.items():
        if all(n_weight == 0 for n_weight in a_weights):
            o_exercises[s_name]['bodyweight'] = True

    a_sessions = sorted(o_sessions.values(), key=lambda o_session: o_session['date'])
    for o_session in a_sessions:
        o_session['created'] = o_session['date'] + 'T00:00:00.000Z'
    o_routine = {
        'id': ROUTINE_ID,
        'name': ROUTINE_NAME,
        'created': FIRST_MONDAY.isoformat() + 'T00:00:00.000Z',
        'days': [{'id': f'day-{s_day}', 'name': f'Día {s_day}', 'slots': o_slots[s_day]} for s_day in DAY_ORDER],
    }
    return {
        'version': 1,
        'exercises': list(o_exercises.values()),
        'routines': [o_routine],
        'activeRoutineId': ROUTINE_ID,
        'sessions': a_sessions,
        'draft': None,
    }


def main():
    s_input_path = sys.argv[1] if len(sys.argv) > 1 else 'registro_entrenos.xlsx'
    s_output_path = sys.argv[2] if len(sys.argv) > 2 else 'mis-datos-excel.json'
    o_state = build_state(read_rows(s_input_path))
    with open(s_output_path, 'w', encoding='utf-8') as o_file:
        json.dump(o_state, o_file, ensure_ascii=False, indent=2)
    print(f"{len(o_state['exercises'])} ejercicios, {len(o_state['sessions'])} sesiones -> {s_output_path}")


if __name__ == '__main__':
    main()
