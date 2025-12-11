import { verificarAutenticacao, getAuthHeaders, checkAuthError, loadMenu } from './auth.js';

const API = 'http://localhost:8080/locais';

const TIPO_LOCAL_MAP = {
    'Sala de Aula': 'SALA_DE_AULA',
    'Auditório': 'AUDITORIO',
    'Pátio': 'PATIO',
    'Biblioteca': 'BIBLIOTECA',
    'Quadra': 'QUADRA',
    'Refeitório': 'REFEITORIO',
    'Secretaria': 'SECRETARIA',
    'Laboratório': 'LABORATORIO',
    'Informática': 'INFORMATICA',
    'Outro': 'OUTRO'
};

const ANO_MAP = {
    '1º': 'PRIMEIRO', '2º': 'SEGUNDO', '3º': 'TERCEIRO', '4º': 'QUARTO', '5º': 'QUINTO',
    '6º': 'SEXTO', '7º': 'SETIMO', '8º': 'OITAVO', '9º': 'NONO'
};

document.addEventListener('DOMContentLoaded', () => {
    if (!verificarAutenticacao()) return;
    loadMenu();
    bindForm();
    listarLocais();
    setupLocalFieldBehavior();
    
    const btnSearchLocal = document.getElementById('btnSearchLocal');
    const inputSearchLocal = document.getElementById('searchLocalId');
    const btnShowAllLocais = document.getElementById('btnShowAllLocais');
    if (btnSearchLocal && inputSearchLocal) btnSearchLocal.addEventListener('click', () => searchLocalById(inputSearchLocal.value));
    if (inputSearchLocal) inputSearchLocal.addEventListener('keyup', (e) => { if (e.key === 'Enter') searchLocalById(inputSearchLocal.value); });
    if (btnShowAllLocais) btnShowAllLocais.addEventListener('click', () => { inputSearchLocal.value = ''; listarLocais(); });
});

function setupLocalFieldBehavior() {
    const selectLocal = document.getElementById('local');
    const anoField = document.getElementById('ano');
    const turmaField = document.getElementById('turma');
    if (!selectLocal) return;

    const updateFields = () => {
        const isClassroom = selectLocal.value === 'SALA_DE_AULA';
        if (anoField) { anoField.disabled = !isClassroom; anoField.required = isClassroom; anoField.value = isClassroom ? anoField.value : ''; }
        if (turmaField) { turmaField.disabled = !isClassroom; turmaField.required = isClassroom; turmaField.value = isClassroom ? turmaField.value : ''; }
    };

    selectLocal.addEventListener('change', updateFields);
    updateFields();
}

function bindForm() {
    const form = document.getElementById('localForm');
    if (form) form.addEventListener('submit', handleSubmit);
    const btnCancel = document.getElementById('btnCancelLocal');
    if (btnCancel) btnCancel.addEventListener('click', () => resetForm());
}

async function listarLocais() {
    try {
        const resp = await fetch(API, { headers: getAuthHeaders() });
        if (checkAuthError(resp)) return;
        if (!resp.ok) throw new Error('Falha ao buscar locais');
        renderTable(await resp.json());
    } catch (error) {
        console.error('Erro listarLocais:', error);
    }
}

async function searchLocalById(id) {
    id = String(id || '').trim();
    if (!id) { listarLocais(); return; }
    try {
        const resp = await fetch(`${API}/${id}`, { headers: getAuthHeaders() });
        if (checkAuthError(resp)) return;
        if (resp.status === 404) return alert('Local não encontrado (ID ' + id + ')');
        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            return alert('Erro ao buscar local: ' + (err.mensagem || resp.status));
        }
        renderTable([await resp.json()]);
    } catch (error) {
        console.error('Erro ao buscar local por id:', error);
        alert('Erro de conexão ao buscar local');
    }
}

function renderTable(locais) {
    const tbody = document.querySelector('#locaisTable tbody');
    tbody.innerHTML = '';
    locais.forEach(l => {
        const idVal = l.localId ?? l.id ?? '';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${idVal || '-'}</td>
            <td>${l.local ?? '-'}</td>
            <td>${l.ano ?? '-'}</td>
            <td>${l.turma ?? '-'}</td>
            <td>
                <button class="btn-edit" data-id="${idVal}">Editar</button>
                <button class="btn-delete" data-id="${idVal}">Excluir</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-edit').forEach(b => b.addEventListener('click', (e) => editLocal(e.currentTarget.dataset.id)));
    tbody.querySelectorAll('.btn-delete').forEach(b => b.addEventListener('click', (e) => deleteLocal(e.currentTarget.dataset.id)));
}

function resetForm() {
    document.getElementById('localForm').reset();
    document.getElementById('localId').value = '';
    document.getElementById('local').dispatchEvent(new Event('change'));
}

async function handleSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('localId').value;
    const localVal = document.getElementById('local').value;
    const anoVal = document.getElementById('ano').value?.trim() || '';
    const turmaVal = document.getElementById('turma').value || '';

    if (localVal !== 'SALA_DE_AULA' && (anoVal !== '' || turmaVal !== '')) {
        return alert('Apenas locais do tipo Sala de Aula podem ter Ano e Turma.');
    }

    const payload = { local: localVal };
    if (localVal === 'SALA_DE_AULA') {
        payload.ano = anoVal;
        payload.turma = turmaVal;
    }

    try {
        const resp = await fetch(id ? `${API}/${id}` : API, {
            method: id ? 'PUT' : 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        if (checkAuthError(resp)) return;
        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            return alert('Erro: ' + (err.message || resp.status));
        }
        alert(id ? 'Local atualizado.' : 'Local cadastrado.');
        resetForm();
        listarLocais();
    } catch (error) {
        alert('Erro de conexão.');
    }
}

async function editLocal(id) {
    try {
        const resp = await fetch(`${API}/${id}`, { headers: getAuthHeaders() });
        if (checkAuthError(resp)) return;
        if (!resp.ok) return alert('Local não encontrado');
        
        const l = await resp.json();
        document.getElementById('localId').value = l.localId ?? l.id ?? '';
        document.getElementById('local').value = TIPO_LOCAL_MAP[l.local] ?? l.local ?? '';
        document.getElementById('ano').value = l.ano ? (ANO_MAP[l.ano] ?? l.ano) : '';
        document.getElementById('turma').value = l.turma ?? '';
        document.getElementById('local').dispatchEvent(new Event('change'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        alert('Erro ao carregar local.');
    }
}

async function deleteLocal(id) {
    if (!confirm('Excluir este local?')) return;
    try {
        const resp = await fetch(`${API}/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
        if (checkAuthError(resp)) return;
        if (resp.ok) { alert('Local excluído.'); listarLocais(); }
        else alert('Falha ao excluir.');
    } catch (error) {
        alert('Erro de conexão.');
    }
}

export { listarLocais };
