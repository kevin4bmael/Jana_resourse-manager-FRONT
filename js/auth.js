export const getToken = () => localStorage.getItem('token');

export const logout = () => {
    localStorage.clear();
    window.location.href = 'login.html';
};

export const verificarAutenticacao = () => {
    if (!getToken()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
};

export const addLogoutListener = () => {
    const btn = document.querySelector('.logout-btn');
    if (btn) btn.addEventListener('click', logout);
};

export const getAuthHeaders = () => {
    const token = getToken();
    return token ? {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    } : (logout(), {});
};

export const checkAuthError = (response) => {
    if (response.status === 401) { logout(); return true; }
    return false;
};

export const getUsuarioDoToken = () => {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    return userData.id ? { userId: userData.id, nome: userData.nome, perfil: userData.perfil || 'COMUM', email: userData.email } : null;
};

export const loadMenu = async () => {
    try {
        const html = await fetch('menu.html').then(r => r.text());
        document.getElementById('sidebar-container').innerHTML = html;
        addLogoutListener();
    } catch (error) {
        console.error('Erro ao carregar menu:', error);
    }
};