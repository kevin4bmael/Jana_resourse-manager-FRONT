import { verificarAutenticacao, getAuthHeaders, checkAuthError, loadMenu } from './auth.js';

const API = 'http://localhost:8080/usuarios';
let usuarioData = null;

document.addEventListener('DOMContentLoaded', async function() {
    if (!verificarAutenticacao()) return;
    await loadMenu();
    carregarDadosUsuario();
    inicializarEventListeners();
});

async function carregarDadosUsuario() {
    try {
        const resp = await fetch(API, { headers: getAuthHeaders() });
        if (checkAuthError(resp)) return;
        if (!resp.ok) throw new Error('Falha ao carregar usuário');

        usuarioData = await resp.json();
        atualizarInterfaceUsuario(usuarioData);
    } catch (error) {
        mostrarAlerta('error', 'Não foi possível carregar os dados do usuário');
    }
}

function atualizarInterfaceUsuario(data) {
    document.getElementById('display-name').textContent = data.nome;
    document.getElementById('display-email').textContent = data.email;
    document.getElementById('display-profile').textContent = data.perfil;
    document.getElementById('nome').value = data.nome;
    document.getElementById('email').value = data.email;
}

function inicializarEventListeners() {
    document.getElementById('profile-form').addEventListener('submit', handleFormSubmit);
    document.getElementById('cancel-btn').addEventListener('click', () => { window.location.href = 'dashboard.html'; });
    document.getElementById('delete-btn').addEventListener('click', () => { document.getElementById('delete-modal').style.display = 'flex'; });
    document.getElementById('cancel-delete').addEventListener('click', () => { document.getElementById('delete-modal').style.display = 'none'; });
    document.getElementById('confirm-delete').addEventListener('click', handleDeleteAccount);
}

async function handleFormSubmit(event) {
    event.preventDefault();
    const nome = document.getElementById('nome').value.trim();
    const email = document.getElementById('email').value.trim();
    const novaSenha = document.getElementById('nova-senha').value;
    const confirmarSenha = document.getElementById('confirmar-senha').value;

    if (novaSenha && novaSenha !== confirmarSenha) return mostrarAlerta('error', 'As senhas não coincidem');

    const payload = { nome, email };
    if (novaSenha) payload.senha = novaSenha;

    try {
        const resp = await fetch(API, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });
        if (checkAuthError(resp)) return;
        if (resp.ok) {
            const body = await resp.json().catch(() => ({}));
            mostrarAlerta('success', body.mensagem || 'Perfil atualizado com sucesso!');
            usuarioData = { ...usuarioData, nome, email };
            atualizarInterfaceUsuario(usuarioData);
            const local = localStorage.getItem('userData');
            if (local) {
                try {
                    const ud = JSON.parse(local);
                    ud.nome = nome; ud.email = email;
                    localStorage.setItem('userData', JSON.stringify(ud));
                } catch (e) {}
            }
        } else {
            const err = await resp.json().catch(() => ({}));
            mostrarAlerta('error', err.mensagem || err.message || 'Falha ao atualizar perfil');
        }
    } catch (error) {
        mostrarAlerta('error', 'Erro de conexão ao atualizar perfil');
    }
}

function handleDeleteAccount() {
    (async () => {
        try {
            const resp = await fetch(API, { method: 'DELETE', headers: getAuthHeaders() });
            if (checkAuthError(resp)) return;
            if (resp.ok) {
                const body = await resp.json().catch(() => ({}));
                mostrarAlerta('success', body.mensagem || 'Usuário deletado com sucesso');
                localStorage.removeItem('token');
                localStorage.removeItem('userData');
                setTimeout(() => { window.location.href = 'login.html'; }, 1500);
            } else {
                const err = await resp.json().catch(() => ({}));
                mostrarAlerta('error', err.mensagem || 'Falha ao excluir conta');
            }
        } catch (error) {
            mostrarAlerta('error', 'Erro de conexão ao excluir conta');
        }
    })();
}

function mostrarAlerta(tipo, mensagem) {
    const container = document.getElementById('alert-container');
    const alert = document.createElement('div');
    alert.className = `alert alert-${tipo}`;
    const icon = tipo === 'success' ? 'check-circle' : 'exclamation-circle';
    alert.innerHTML = `<i class="fas fa-${icon}"></i><span>${mensagem}</span>`;
    container.appendChild(alert);
    setTimeout(() => { alert.remove(); }, 5000);
}