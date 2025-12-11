const API_URL = 'http://localhost:8080/reservas';
const RECURSOS_API = 'http://localhost:8080/recursos';
const LOCAIS_API = 'http://localhost:8080/locais';

let locaisCache = [];

document.addEventListener('DOMContentLoaded', () => {
    fetch('menu.html').then(r => r.text()).then(data => { document.getElementById('sidebar-container').innerHTML = data; });
    if (!localStorage.getItem('token')) { window.location.href = 'index.html'; }
    listarReservas();
    listarRecursos();
    listarLocais();
    setupModal();
    setDataMinima();
});

function setDataMinima() {
    const inputData = document.getElementById('dataReservada');
    if (inputData) {
        const hoje = new Date();
        inputData.min = hoje.toISOString().split('T')[0];
    }
}

async function listarLocais() {
    const token = localStorage.getItem('token');
    try {
        const response = await fetch(LOCAIS_API, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
            locaisCache = await response.json() || [];
            populateLocalSelect();
        }
    } catch (error) {
        console.error('Erro ao buscar locais:', error);
    }
}

function formatarNomeLocal(local) {
    if (local.local === 'SALA_DE_AULA' && local.ano) {
        return `${local.local} - ${local.ano} (${local.turma})`;
    }
    return local.local;
}

function populateLocalSelect() {
    const select = document.getElementById('localSelect');
    if (!select) return;
    
    select.innerHTML = '<option value="">Selecione um local</option>';
    locaisCache.forEach(local => {
        const option = document.createElement('option');
        option.value = local.localId;
        option.textContent = formatarNomeLocal(local);
        select.appendChild(option);
    });

    select.addEventListener('change', (e) => {
        document.getElementById('localId').value = e.target.value;
    });
}

async function listarRecursos() {
    const token = localStorage.getItem('token');
    try {
        const response = await fetch(RECURSOS_API, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) renderizarRecursos(await response.json());
    } catch (error) {
        console.error('Erro ao buscar recursos:', error);
    }
}

function renderizarRecursos(recursos) {
    const container = document.getElementById('recursos-list');
    if (!container) return;
    container.innerHTML = '';

    recursos.forEach(r => {
        const card = document.createElement('div');
        card.className = 'recurso-card';
        card.innerHTML = `
            <div class="recurso-info">
                <strong>${r.item}</strong>
                <div>ID: ${r.recursoId} • Patrimônio: ${r.codPatrimonio}</div>
                <div>Estado: ${r.funcional}</div>
            </div>
            <div class="recurso-actions">
                <button class="btn-primary btn-reservar" data-id="${r.recursoId}">Reservar</button>
            </div>
        `;
        container.appendChild(card);
    });

    container.querySelectorAll('.btn-reservar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            abrirModalReservaComRecurso(id);
        });
    });
}

function abrirModalReservaComRecurso(recursoId) {
    document.getElementById('reservaForm').reset();
    document.getElementById('reservaId').value = '';
    document.getElementById('recursoId').value = recursoId;
    document.getElementById('localSelect').value = '';
    document.getElementById('localId').value = '';
    document.getElementById('modalTitle').textContent = 'Nova Reserva';
    document.getElementById('modalReserva').style.display = 'block';
}

function getUsuarioDoToken() {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return { email: payload.sub, nome: payload.nome || payload.username || 'Usuário', perfil: payload.roles || [] };
    } catch (error) {
        return null;
    }
}

function setupModal() {
    const modal = document.getElementById('modalReserva');
    const btnCancel = document.getElementById('btnCancel');
    const spanClose = document.getElementsByClassName('close')[0];

    const fecharModal = () => modal.style.display = 'none';

    spanClose.onclick = fecharModal;
    btnCancel.onclick = fecharModal;
    window.onclick = (event) => { if (event.target == modal) fecharModal(); };

    document.getElementById('reservaForm').addEventListener('submit', salvarReserva);
}

async function listarReservas() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(API_URL, { headers: { 'Authorization': `Bearer ${token}` } });

        if (response.status === 403) return alert('Acesso negado.');
        
        if (response.ok) {
            renderizarTabela(await response.json());
        } else if (response.status === 500) {
            console.error('Erro 500 ao carregar reservas. Banco pode ter dados inválidos');
            renderizarTabela([]);
        } else {
            alert('Erro ao carregar reservas.');
            renderizarTabela([]);
        }
    } catch (error) {
        console.error('Erro de conexão ao carregar reservas:', error);
        alert('Erro de conexão ao carregar reservas.');
        renderizarTabela([]);
    }
}

function renderizarTabela(reservas) {
    const tbody = document.querySelector('#reservasTable tbody');
    tbody.innerHTML = '';

    if (!reservas || reservas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Nenhuma reserva encontrada</td></tr>';
        return;
    }

    reservas.forEach(reserva => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${reserva.reservaId ?? reserva.id ?? '-'}</td>
            <td>${reserva.recursoId ?? '-'}</td>
            <td>${reserva.localId ?? '-'}</td>
            <td>${formatarData(reserva.dataReservada)}</td>
            <td>${reserva.periodo ?? '-'}</td>
            <td>${reserva.horaRetirada || '-'} - ${reserva.horaEntrega || '-'}</td>
            <td>${reserva.status || '-'}</td>
            <td>
                <button class="btn-edit" data-id="${reserva.reservaId || reserva.id}">Editar</button>
                <button class="btn-delete" data-id="${reserva.reservaId || reserva.id}">Excluir</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', (e) => carregarReserva(e.currentTarget.dataset.id));
    });
    tbody.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => deletarReserva(e.currentTarget.dataset.id));
    });
}

function formatarData(dataString) {
    if(!dataString) return '';
    return new Date(dataString).toLocaleDateString('pt-BR');
}

async function salvarReserva(e) {
    e.preventDefault();
    
    const id = document.getElementById('reservaId').value;
    const isEdit = !!id;
    const token = localStorage.getItem('token');

    const rawRecursoId = document.getElementById('recursoId').value;
    const rawLocalId = document.getElementById('localId').value || document.getElementById('localSelect').value;
    const rawDataReservada = document.getElementById('dataReservada').value;
    const rawPeriodo = document.getElementById('periodo').value;
    const rawHoraRetirada = document.getElementById('horaRetirada').value;
    const rawHoraEntrega = document.getElementById('horaEntrega').value;
    const observacao = document.getElementById('observacao').value;

    if (!rawRecursoId || !rawLocalId || !rawDataReservada || !rawPeriodo || !rawHoraRetirada) {
        return alert('Os campos Recurso, Local, Data, Período e Hora de Retirada são obrigatórios.');
    }

    const hoje = new Date();
    const hojeStr = hoje.toISOString().split('T')[0];
    if (rawDataReservada < hojeStr) {
        return alert('Não é possível reservar para datas passadas.');
    }

    const recursoId = parseInt(rawRecursoId, 10);
    const localId = parseInt(rawLocalId, 10);
    if (isNaN(recursoId) || isNaN(localId)) { return alert('ID de recurso ou local inválido.'); }

    const periodo = String(rawPeriodo || '').toUpperCase();
    const normHora = (h) => h ? (h.length === 5 ? h + ':00' : h) : null;
    const horaRetirada = normHora(rawHoraRetirada);
    const horaEntrega = normHora(rawHoraEntrega);

    const dto = { recursoId, localId, dataReservada: rawDataReservada, periodo, horaRetirada, observacao };
    if (horaEntrega) dto.horaEntrega = horaEntrega;

    const url = isEdit ? `${API_URL}/${id}` : API_URL;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(dto)
        });

        if (response.ok) {
            alert(isEdit ? 'Reserva atualizada!' : 'Reserva criada!');
            document.getElementById('modalReserva').style.display = 'none';
            listarReservas();
        } else if (response.status === 400) {
            const erro = await response.json();
            alert(`Erro: ${erro.message || 'Dados inválidos'}`);
        } else if (response.status === 401) {
            alert('Sessão expirada. Faça login novamente.');
            window.location.href = 'login.html';
        } else if (response.status === 403) {
            alert('Você não tem permissão para fazer esta ação.');
        } else {
            try {
                const erro = await response.json();
                alert(`Erro ${response.status}: ${erro.message || 'Falha ao salvar'}`);
            } catch {
                alert(`Erro ${response.status} ao salvar reserva`);
            }
        }
    } catch (error) {
        alert('Erro de conexão ao salvar reserva');
    }
}

async function carregarReserva(id) {
    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const reserva = await response.json();
            
            document.getElementById('reservaId').value = reserva.reservaId || reserva.id;
            document.getElementById('recursoId').value = reserva.recursoId;
            document.getElementById('localId').value = reserva.localId;
            document.getElementById('localSelect').value = reserva.localId;
            document.getElementById('dataReservada').value = reserva.dataReservada;
            document.getElementById('periodo').value = (reserva.periodo ? String(reserva.periodo).toUpperCase() : 'MANHA');
            const hrRet = reserva.horaRetirada ? String(reserva.horaRetirada).split(':').slice(0,2).join(':') : '';
            const hrEnt = reserva.horaEntrega ? String(reserva.horaEntrega).split(':').slice(0,2).join(':') : '';
            document.getElementById('horaRetirada').value = hrRet;
            document.getElementById('horaEntrega').value = hrEnt;
            document.getElementById('observacao').value = reserva.observacao || '';

            document.getElementById('modalTitle').textContent = 'Editar Reserva';
            document.getElementById('modalReserva').style.display = 'block';
        } else if (response.status === 401 || response.status === 403 || response.status === 404) {
            const msgs = { 401: 'Sessão expirada. Faça login novamente.', 403: 'Você não tem permissão para editar esta reserva.', 404: 'Reserva não encontrada.' };
            alert(msgs[response.status]);
            if (response.status === 401) window.location.href = 'login.html';
        } else {
            alert(`Erro ${response.status} ao carregar reserva.`);
        }
    } catch (error) {
        alert('Erro de conexão ao carregar reserva');
    }
}

async function deletarReserva(id) {
    if (!confirm('Tem certeza que deseja cancelar esta reserva?')) return;

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            alert('Reserva cancelada com sucesso.');
            listarReservas();
        } else if (response.status === 401 || response.status === 403 || response.status === 404) {
            const msgs = { 401: 'Sessão expirada. Faça login novamente.', 403: 'Você não tem permissão para cancelar esta reserva.', 404: 'Reserva não encontrada.' };
            alert(msgs[response.status]);
            if (response.status === 401) window.location.href = 'login.html';
            if (response.status === 404) listarReservas();
        } else {
            alert(`Erro ${response.status} ao cancelar reserva.`);
        }
    } catch (error) {
        alert('Erro de conexão ao cancelar reserva');
    }
}