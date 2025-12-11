import { verificarAutenticacao, getAuthHeaders, checkAuthError, loadMenu } from './auth.js';

const API_URL = 'http://localhost:8080/recursos';
let recursosCache = [];

document.addEventListener('DOMContentLoaded', () => {
    if (!verificarAutenticacao()) return;
    loadMenu();
    fetchRecursos();
    const form = document.getElementById('recursoForm');
    if (form) form.addEventListener('submit', handleFormSubmit);

    const btnSearch = document.getElementById('btnSearchRecurso');
    const inputSearch = document.getElementById('searchId');
    const btnShowAll = document.getElementById('btnShowAllRecursos');
    if (btnSearch && inputSearch) btnSearch.addEventListener('click', () => searchRecursoById(inputSearch.value));
    if (inputSearch) inputSearch.addEventListener('keyup', (e) => { if (e.key === 'Enter') searchRecursoById(inputSearch.value); });
    if (btnShowAll) btnShowAll.addEventListener('click', () => { inputSearch.value = ''; fetchRecursos(); });
});

async function fetchRecursos() {
    try {
        const response = await fetch(API_URL, { headers: getAuthHeaders() });
        if (checkAuthError(response)) return;
        if (!response.ok) throw new Error();
        
        recursosCache = await response.json() || [];
        renderTable(recursosCache);
    } catch (error) {}
}

async function searchRecursoById(id) {
    id = String(id || '').trim();
    if (!id) { fetchRecursos(); return; }
    try {
        const response = await fetch(`${API_URL}/${id}`, { headers: getAuthHeaders() });
        if (checkAuthError(response)) return;
        if (response.status === 404) return alert('Recurso não encontrado (ID ' + id + ')');
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            return alert('Erro ao buscar recurso: ' + (err.mensagem || response.status));
        }
        renderTable([await response.json()]);
    } catch (error) {
        alert('Erro de conexão ao buscar recurso');
    }
}

function renderTable(recursos) {
    const tbody = document.getElementById('recursos-table-body');
    tbody.innerHTML = '';
    recursos.forEach(rec => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${rec.recursoId}</td>
            <td>${rec.codPatrimonio}</td>
            <td>${rec.item}</td>
            <td>${rec.numero}</td>
            <td>${rec.funcional}</td>
            <td>${rec.observacao || '-'}</td>
            <td>
                <button class="btn-edit" data-id="${rec.recursoId}">Editar</button>
                <button class="btn-delete" data-id="${rec.recursoId}">Excluir</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-edit').forEach(b => b.addEventListener('click', (e) => editRecurso(e.currentTarget.dataset.id)));
    tbody.querySelectorAll('.btn-delete').forEach(b => b.addEventListener('click', (e) => deleteRecurso(e.currentTarget.dataset.id)));
}

function resetForm() {
    document.getElementById('recursoForm').reset();
    document.getElementById('recursoId').value = '';
}

async function editRecurso(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`, { headers: getAuthHeaders() });
        if (checkAuthError(response)) return;
        if (!response.ok) throw new Error('Erro ao buscar recurso');

        const rec = await response.json();
        document.getElementById('recursoId').value = rec.recursoId;
        document.getElementById('codPatrimonio').value = rec.codPatrimonio;
        document.getElementById('item').value = rec.item;
        document.getElementById('numero').value = rec.numero;
        document.getElementById('funcional').value = rec.funcional;
        document.getElementById('observacao').value = rec.observacao || '';
        document.getElementById('codPatrimonio').focus();
    } catch (error) {
        alert('Erro ao carregar recurso.');
    }
}

async function deleteRecurso(id) {
    if (!confirm('Excluir este recurso?')) return;
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (checkAuthError(response)) return;
        if (response.ok) fetchRecursos();
    } catch (error) {
        alert('Erro de conexão.');
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('recursoId').value;
    const dto = {
        codPatrimonio: document.getElementById('codPatrimonio').value.trim(),
        item: document.getElementById('item').value.trim(),
        numero: parseInt(document.getElementById('numero').value),
        funcional: document.getElementById('funcional').value,
        observacao: document.getElementById('observacao').value.trim()
    };
    
    if (!dto.codPatrimonio || !dto.item || isNaN(dto.numero) || dto.numero <= 0 || !dto.funcional) {
        return alert('Por favor, preencha todos os campos obrigatórios corretamente.');
    }

    const codigo = dto.codPatrimonio.toLowerCase();
    if (!id) {
        if (recursosCache.some(r => (r.codPatrimonio || '').toLowerCase() === codigo)) {
            return alert('Esse código de patrimônio já existe. Use outro código.');
        }
    } else {
        if (recursosCache.some(r => r.codPatrimonio && r.codPatrimonio.toLowerCase() === codigo && String(r.recursoId) !== String(id))) {
            return alert('Esse código de patrimônio já pertence a outro recurso.');
        }
    }
    
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_URL}/${id}` : API_URL;
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(dto)
        });
        
        if (checkAuthError(response)) return;
        if (response.status === 400) {
            const error = await response.json();
            return alert('Erro: ' + (error.message || 'Dados inválidos'));
        }
        if (response.status === 403) return alert('Você não tem permissão para gerenciar recursos.');
        if (response.ok) {
            alert(id ? 'Recurso atualizado com sucesso!' : 'Recurso criado com sucesso!');
            fetchRecursos();
            resetForm();
        } else {
            alert('Erro ao salvar recurso. Status: ' + response.status);
        }
    } catch (error) {
        alert('Erro de conexão com o servidor.');
    }
}

window.onclick = function(event) {
    if (event.target == document.getElementById('recursoModal')) {
        document.getElementById('recursoModal').style.display = 'none';
    }
};

window.editRecurso = editRecurso;
window.deleteRecurso = deleteRecurso;