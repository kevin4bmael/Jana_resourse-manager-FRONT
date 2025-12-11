import { verificarAutenticacao, getAuthHeaders, checkAuthError, getUsuarioDoToken, loadMenu } from './auth.js';

document.addEventListener('DOMContentLoaded', () => {
    if (!verificarAutenticacao()) return;
    loadMenu();
});

async function buscarReserva() {
    const codigo = document.getElementById('codigoReserva').value;
    if (!codigo) {
        alert('Por favor, digite o código da reserva');
        return;
    }

    const codigoNum = parseInt(codigo);
    if (isNaN(codigoNum) || codigoNum <= 0) {
        alert('O código da reserva deve ser um número válido');
        return;
    }
    
    try {
        const response = await fetch(`http://localhost:8080/reservas/${codigoNum}`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const reserva = await response.json();
            const usuario = getUsuarioDoToken();

            // Buscar dados do recurso para obter nome e número
            let recursoNome = 'Recurso';
            let numeroRecurso = '';
            if (reserva.recursoId) {
                try {
                    const recursoResponse = await fetch(`http://localhost:8080/recursos/${reserva.recursoId}`, {
                        headers: getAuthHeaders()
                    });
                    if (recursoResponse.ok) {
                        const recurso = await recursoResponse.json();
                        recursoNome = recurso.nome || 'Recurso';
                        numeroRecurso = recurso.numero || '';
                    }
                } catch (e) {
                    console.error('Erro ao buscar recurso:', e);
                }
            }

            // Buscar dados do local para obter ano e turma
            let anoLocal = '';
            let turmaLocal = '';
            if (reserva.localId) {
                try {
                    const localResponse = await fetch(`http://localhost:8080/locais/${reserva.localId}`, {
                        headers: getAuthHeaders()
                    });
                    if (localResponse.ok) {
                        const local = await localResponse.json();
                        anoLocal = local.ano || '';
                        turmaLocal = local.turma || '';
                    }
                } catch (e) {
                    console.error('Erro ao buscar local:', e);
                }
            }

            // Preencher campos conforme ReservaResponseDTO retornado
            document.getElementById('reservaId').value = reserva.reservaId || '';
            document.getElementById('nomeSolicitante').value = usuario.nome || 'Usuário';
            document.getElementById('itemReserva').value = recursoNome;
            document.getElementById('numeroItem').value = numeroRecurso;
            document.getElementById('anoItem').value = anoLocal;
            document.getElementById('turmaReserva').value = turmaLocal;
            
            // Mapear valor do período para opção correta
            const periodoValue = reserva.periodo === 'MANHA' ? 'MANHA' : 
                                 reserva.periodo === 'TARDE' ? 'TARDE' :
                                 reserva.periodo === 'NOITE' ? 'NOITE' :
                                 'MANHA';
            document.getElementById('periodoReserva').value = periodoValue;
            
            document.getElementById('recursoId').value = reserva.recursoId || '';
            document.getElementById('localId').value = reserva.localId || '';

            document.getElementById('btnConfirmarRetirada').disabled = false;
            
            alert('Reserva encontrada! Revise os dados e confirme a retirada.');
        } else if (response.status === 404) {
            alert('Erro: Reserva não encontrada');
        } else if (response.status === 401) {
            checkAuthError(response);
        } else {
            const erro = await response.text();
            alert('Erro: ' + erro);
        }
    } catch (error) {
        console.error('Erro buscarReserva:', error);
        alert('Erro de conexão com o servidor');
    }
}

async function buscarRegistroDevolucao() {
    const codigo = document.getElementById('codigoRegistro').value;
    if (!codigo) {
        alert('Por favor, digite o código do registro');
        return;
    }

    const codigoNum = parseInt(codigo);
    if (isNaN(codigoNum) || codigoNum <= 0) {
        alert('Erro: O código do registro deve ser um número válido');
        return;
    }
    
    try {
        const usuario = getUsuarioDoToken();
        if (!usuario) {
            alert('Erro ao obter dados do usuário');
            return;
        }
        
        let url;
        if (usuario.perfil === 'ADMINISTRADOR') {
            url = 'http://localhost:8080/registro?acao=listar';
        } else {
            url = `http://localhost:8080/registro?acao=listarPorUsuario&userId=${usuario.userId}`;
        }
        
        const response = await fetch(url, { headers: getAuthHeaders() });
        
        if (response.ok) {
            const registros = await response.json();
            
            const registro = registros.find(r => 
                r.id == codigoNum || 
                r.registroId == codigoNum || 
                r.codigo == codigoNum
            );
            
            if (!registro) {
                alert('Erro: Registro não encontrado');
                return;
            }
            
            if (registro.statusEntrega === 'DEVOLVIDO') {
                alert('Erro: Este item já foi devolvido!');
                return;
            }
            
            document.getElementById('nomeDevolucao').value = registro.nome || registro.nomeSolicitante;
            document.getElementById('itemDevolucao').value = registro.item || registro.recursoNome;
            document.getElementById('dataRetirada').value = registro.momentoRetirada ? 
                new Date(registro.momentoRetirada).toLocaleString('pt-BR') : 'Data não disponível';
            
            document.getElementById('registroId').value = registro.id || registro.registroId;
            
            document.getElementById('btnConfirmarDevolucao').disabled = false;
            
            alert('Registro encontrado! Revise os dados e confirme a devolução.');
        } else if (response.status === 401) {
            checkAuthError(response);
        } else {
            alert('Erro ao buscar registro');
        }
    } catch (error) {
        alert('Erro de conexão com o servidor');
    }
}

document.getElementById('formRetirada').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const usuario = getUsuarioDoToken();
    if (!usuario) {
        alert('Erro ao obter dados do usuário');
        return;
    }
    
    const statusRecursoValue = document.getElementById('statusRecurso').value;
    const periodoValueRaw = document.getElementById('periodoReserva').value;
    const anoValue = document.getElementById('anoItem').value;
    
    console.log('Valores capturados:', { statusRecursoValue, periodoValueRaw, anoValue });
    
    const periodoMap = { 
        'MANHA': 'MANHA', 'TARDE': 'TARDE', 'NOITE': 'MANHA',
        'Manha': 'MANHA', 'Tarde': 'TARDE', 'Noite': 'MANHA'
    };
    const anoMap = {
        'PRIMEIRO': '1', 'Primeiro': '1', '1º': '1', '1': '1',
        'SEGUNDO': '2', 'Segundo': '2', '2º': '2', '2': '2',
        'TERCEIRO': '3', 'Terceiro': '3', '3º': '3', '3': '3',
        'QUARTO': '4', 'Quarto': '4', '4º': '4', '4': '4',
        'QUINTO': '5', 'Quinto': '5', '5º': '5', '5': '5',
        'SEXTO': '6', 'Sexto': '6', '6º': '6', '6': '6',
        'SETIMO': '7', 'Sétimo': '7', '7º': '7', '7': '7',
        'OITAVO': '8', 'Oitavo': '8', '8º': '8', '8': '8',
        'NONO': '9', 'Nono': '9', '9º': '9', '9': '9'
    };
    
    const periodoFinal = periodoMap[periodoValueRaw] || 'MANHA';
    
    const dto = {
        reservaId: document.getElementById('reservaId').value || null,
        userId: parseInt(usuario.userId),
        recursoId: parseInt(document.getElementById('recursoId').value),
        localId: parseInt(document.getElementById('localId').value),
        movimentacaoId: 0,
        nome: document.getElementById('nomeSolicitante').value,
        item: document.getElementById('itemReserva').value,
        numero: parseInt(document.getElementById('numeroItem').value) || 0,
        ano: anoMap[anoValue] || '1',
        turma: document.getElementById('turmaReserva').value || 'A',
        periodo: periodoFinal,
        statusRecurso: 'OCUPADO',
        statusEntrega: 'AUSENTE'
    };
    
    console.log('DTO enviado:', dto);
    
    try {
        const response = await fetch('http://localhost:8080/registro?acao=retirar', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(dto)
        });
        
        if (response.ok) {
            alert('Retirada registrada com sucesso!');
            
            document.getElementById('formRetirada').reset();
            document.getElementById('btnConfirmarRetirada').disabled = true;
            document.getElementById('codigoReserva').focus();
        } else if (response.status === 401) {
            checkAuthError(response);
        } else {
            const erro = await response.text();
            alert('Erro: ' + erro);
        }
    } catch (error) {
        alert('Erro de conexão com o servidor');
    }
});

document.getElementById('formDevolucao').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const statusRecursoValue = document.getElementById('statusRecursoPosUso').value;
    const statusMap = { 'DISPONIVEL': 'DISPONIVEL', 'OCUPADO': 'OCUPADO', 'RESERVADO': 'RESERVADO' };
    
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const momentoDevolucao = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    
    const dto = {
        registroId: parseInt(document.getElementById('registroId').value),
        momentoDevolucao: momentoDevolucao,
        statusRecurso: statusMap[statusRecursoValue] || 'DISPONIVEL',
        statusEntrega: 'ENTREGUE'
    };
    
    console.log('DTO devolução:', dto);
    
    try {
        const registroId = document.getElementById('registroId').value;
        const response = await fetch(`http://localhost:8080/registro/${registroId}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(dto)
        });
        
        if (response.ok) {
            alert('Devolução registrada com sucesso!');
            
            document.getElementById('formDevolucao').reset();
            document.getElementById('btnConfirmarDevolucao').disabled = true;
            document.getElementById('codigoRegistro').focus();
        } else if (response.status === 401) {
            checkAuthError(response);
        } else {
            const erro = await response.text();
            alert('Erro: ' + erro);
        }
   } catch (error) {
        alert('Erro de conexão com o servidor');
    }
});

function showTab(tabId) {
    document.querySelectorAll('.form-section').forEach(section => {
        section.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabId).classList.add('active');
    
    const activeBtn = Array.from(document.querySelectorAll('.tab-btn'))
        .find(btn => btn.getAttribute('onclick').includes(tabId));
    
    if (activeBtn) activeBtn.classList.add('active');
}

window.buscarReserva = buscarReserva;
window.buscarRegistroDevolucao = buscarRegistroDevolucao;
window.showTab = showTab;