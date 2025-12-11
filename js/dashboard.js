import { getToken, verificarAutenticacao, addLogoutListener, getUsuarioDoToken, getAuthHeaders } from './auth.js';

const BASE = 'http://localhost:8080/registro';

document.addEventListener('DOMContentLoaded', () => {
    verificarAutenticacao(); 
    fetch('menu.html').then(r => r.text()).then(data => {
        document.getElementById('sidebar-container').innerHTML = data;
        addLogoutListener();
        destacarMenuAtivo();
    }).catch(err => console.error('Erro ao carregar menu:', err));
    
    inicializarDashboard();  
});

function destacarMenuAtivo() {
    const paginaAtual = window.location.pathname.split("/").pop();
    document.querySelectorAll('.sidebar nav a').forEach(link => {
        if (link.getAttribute('href') === paginaAtual) link.classList.add('active');
    });
}

async function inicializarDashboard() {
    const dataDisplay = document.getElementById('current-date');
    if (dataDisplay) dataDisplay.textContent = new Date().toLocaleDateString('pt-BR');
    
    const usuario = getUsuarioDoToken();
    if (usuario) {
        document.getElementById('user-name').textContent = `Bem-vindo, ${usuario.nome}!`;
    }

    await carregarRegistrosDoUsuario();
    await carregarPendenciasDoUsuario();
}

async function carregarRegistrosDoUsuario() {
    const usuario = getUsuarioDoToken();
    if (!usuario) return;

    try {
        const response = await fetch(`${BASE}?acao=listarPorUsuario&userId=${usuario.userId}`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error();
        const dados = await response.json();
        if (Array.isArray(dados)) {
            document.getElementById('total-user-registros').textContent = dados.length;
        }
    } catch (error) {
        console.error('Erro ao carregar registros do usuário:', error);
    }
}

async function carregarPendenciasDoUsuario() {
    const usuario = getUsuarioDoToken();
    if (!usuario) return;

    try {
        const response = await fetch(`${BASE}?acao=listarPorUsuario&userId=${usuario.userId}`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error();
        const registros = await response.json();
        
        const pendentes = registros.filter(r => !r.momentoDevolucao);
        document.getElementById('total-user-pendentes').textContent = pendentes.length;
        
        renderizarTabela(pendentes);
    } catch (error) {
        console.error('Erro ao carregar pendências:', error);
    }
}

function renderizarTabela(lista) {
    const tbody = document.querySelector('#tabela-pendentes tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align: center;">Nenhum item pendente</td></tr>';
        return;
    }

    lista.forEach(item => {
        const tr = document.createElement('tr');
        const dataRetirada = item.momentoRetirada ? new Date(item.momentoRetirada).toLocaleString('pt-BR') : '-';

        tr.innerHTML = `
            <td>${item.item || item.nomeRecurso || 'Recurso #' + item.recursoId}</td>
            <td>${dataRetirada}</td>
            <td><span class="status-pendente">Aguardando Devolução</span></td>
        `;
        tbody.appendChild(tr);
    });
}