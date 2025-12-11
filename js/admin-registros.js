import { verificarAutenticacao, getAuthHeaders, checkAuthError, loadMenu } from './auth.js';

const BASE = 'http://localhost:8080/registro';
let registrosCache = [];
let currentAction = 'listar';

document.addEventListener('DOMContentLoaded', () => {
    if (!verificarAutenticacao()) return;
    loadMenu();
    bindControls();
    fetchList('listar');
});

function bindControls() {
    const btnSearch = document.getElementById('btnSearchRegistro');
    const inputSearch = document.getElementById('searchRegistroId');
    const btnShowAll = document.getElementById('btnShowAllRegistros');
    const btnListByUser = document.getElementById('btnListByUser');
    const inputUser = document.getElementById('searchUserId');
    const btnPendentes = document.getElementById('btnListPendentes');

    if (btnSearch && inputSearch) btnSearch.addEventListener('click', () => searchRegistroById(inputSearch.value));
    if (inputSearch) inputSearch.addEventListener('keyup', (e) => { if (e.key === 'Enter') searchRegistroById(inputSearch.value); });
    if (btnShowAll) btnShowAll.addEventListener('click', () => { inputSearch.value = ''; fetchList('listar'); });

    if (btnListByUser && inputUser) btnListByUser.addEventListener('click', () => {
        const uid = String(inputUser.value || '').trim();
        if (!uid) return alert('Informe um ID do usuário');
        fetchList('listarPorUsuario', { userId: uid });
    });

    if (btnPendentes) btnPendentes.addEventListener('click', () => fetchList('listarPendentes'));
}

async function fetchList(action, params = {}) {
    currentAction = action;
    try {
        let url = `${BASE}?acao=${action}`;
        Object.keys(params).forEach(k => { url += `&${k}=${encodeURIComponent(params[k])}`; });
        const response = await fetch(url, { headers: getAuthHeaders() });
        if (checkAuthError(response)) return;
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            return alert('Erro ao buscar registros: ' + (err.mensagem || response.status));
        }
        registrosCache = await response.json() || [];
        renderTable(registrosCache);
    } catch (error) {
        alert('Erro ao buscar registros.');
    }
}

async function searchRegistroById(id) {
    id = String(id || '').trim();
    if (!id) { fetchList('listar'); return; }
    const found = registrosCache.filter(r => String(r.registroId) === String(id));
    if (found.length) return renderTable(found);
    await fetchList('listar');
    const after = registrosCache.filter(r => String(r.registroId) === String(id));
    if (after.length) return renderTable(after);
    alert('Registro não encontrado (ID ' + id + ')');
}

function renderTable(registros) {
    const tbody = document.getElementById('registros-table-body');
    tbody.innerHTML = '';
    registros.forEach(rec => {
        // normalize fields from different DTOs
        const nome = rec.nomeUsuario || rec.nome || '-';
        const item = rec.nomeRecurso || rec.item || '-';
        const numero = rec.numeroRecurso || rec.numero || '-';
        const local = rec.localCompleto || (rec.localId ? String(rec.localId) : '-') || '-';
        const ano = rec.ano || '-';
        const turma = rec.turma || '-';
        const periodo = rec.periodo || '-';
        const retirada = rec.momentoRetirada || '-';
        const devolucao = rec.momentoDevolucao || rec.momentoDevolucao || '-';
        const statusEntrega = rec.statusEntrega || '-';
        const statusRecurso = rec.statusRecurso || '-';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${rec.registroId || '-'}</td>
            <td>${nome}</td>
            <td>${item}</td>
            <td>${numero}</td>
            <td>${ano}</td>
            <td>${turma}</td>
            <td>${periodo}</td>
            <td>${retirada}</td>
            <td>${devolucao}</td>
            <td>${statusEntrega}</td>
            <td>${statusRecurso}</td>
            <td>
                <button class="btn-view" data-id="${rec.registroId}">Ver</button>
                ${ (statusEntrega !== 'ENTREGUE' && !devolucao) ? `<button class="btn-devolver" data-id="${rec.registroId}">Devolver</button>` : '' }
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-view').forEach(b => b.addEventListener('click', (e) => viewRegistro(e.currentTarget.dataset.id)));
    tbody.querySelectorAll('.btn-devolver').forEach(b => b.addEventListener('click', (e) => devolverRegistro(e.currentTarget.dataset.id)));
}

function viewRegistro(id) {
    const rec = registrosCache.find(r => String(r.registroId) === String(id));
    if (!rec) return alert('Registro não encontrado');
    const nome = rec.nomeUsuario || rec.nome || '-';
    const item = rec.nomeRecurso || rec.item || '-';
    const numero = rec.numeroRecurso || rec.numero || '-';
    const details = [
        `ID: ${rec.registroId}`,
        `Nome: ${nome}`,
        `Item: ${item}`,
        `Número: ${numero}`,
        `Ano: ${rec.ano || '-'}`,
        `Turma: ${rec.turma || '-'}`,
        `Período: ${rec.periodo || '-'}`,
        `Local: ${rec.localCompleto || rec.localId || '-'}`,
        `Retirada: ${rec.momentoRetirada || '-'}`,
        `Devolução: ${rec.momentoDevolucao || '-'}`,
        `Status Entrega: ${rec.statusEntrega || '-'}`,
        `Status Recurso: ${rec.statusRecurso || '-'}`
    ].join('\n');
    alert(details);
}

async function devolverRegistro(id) {
    if (!confirm('Confirmar devolução do registro ID ' + id + '?')) return;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const iso = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const dto = {
        registroId: parseInt(id),
        momentoDevolucao: iso,
        statusRecurso: 'DISPONIVEL',
        statusEntrega: 'ENTREGUE'
    };
    try {
        const response = await fetch(`${BASE}?acao=devolver`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(dto)
        });
        if (checkAuthError(response)) return;
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            return alert('Erro ao devolver: ' + (err.mensagem || response.status));
        }
        alert('Devolução registrada com sucesso');
        // atualizar view atual
        fetchList(currentAction);
    } catch (error) {
        alert('Erro ao enviar devolução');
    }
}

window.viewRegistro = viewRegistro;
