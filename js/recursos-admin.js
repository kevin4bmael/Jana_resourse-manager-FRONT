
const API_URL = "http://localhost:8080/recursos"; 


function loadMenu() {
    fetch("menu.html")
        .then(response => response.text())
        .then(data => {
            document.getElementById("sidebar-container").innerHTML = data;
        })
        .catch(err => console.error("Erro ao carregar menu:", err));
}

async function carregarRecursos() {
    try {
   
        const response = await fetch(API_URL); 
        if (!response.ok) throw new Error("Erro na requisição");
        
        const recursos = await response.json(); 
        const tbody = document.getElementById("tabela-corpo");
        tbody.innerHTML = ""; 

        recursos.forEach(recurso => {

            const tr = document.createElement("tr");

            tr.innerHTML = `
                <td>${recurso.recursoId}</td>
                <td>${recurso.codPatrimonio}</td>
                <td>${recurso.item}</td>
                <td>${recurso.numero}</td>
                <td>${formatarFuncional(recurso.funcional)}</td>
                <td>${recurso.observacao || '-'}</td>
                <td>
                    <button class="btn btn-edit" onclick="abrirModalEdicao(${recurso.recursoId})">Editar</button>
                    <button class="btn btn-delete" onclick="excluirRecurso(${recurso.recursoId})">Excluir</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

    } catch (error) {
        console.error("Erro ao listar recursos:", error);
        alert("Não foi possível carregar a lista de recursos.");
    }
}


function formatarFuncional(status) {

    return status; 
}

let recursoAtualId = null; 

async function abrirModalEdicao(id) {
    try {
 
        const response = await fetch(`${API_URL}/${id}`);
        const recurso = await response.json();

        document.getElementById("edit-id").value = recurso.recursoId;
        document.getElementById("edit-item").value = recurso.item;
        document.getElementById("edit-funcional").value = recurso.funcional;

        recursoAtualId = id; 
        

        document.getElementById("editModal").style.display = "flex";

    } catch (error) {
        console.error("Erro ao buscar recurso:", error);
    }
}

function fecharModal() {
    document.getElementById("editModal").style.display = "none";
    recursoAtualId = null;
}

async function salvarEdicao() {
    if (!recursoAtualId) return;


    const novoNome = document.getElementById("edit-item").value;
    const novaSituacao = document.getElementById("edit-funcional").value;

    
    const payload = {
        item: novoNome,
        funcional: novaSituacao
    };

    try {
        const response = await fetch(`${API_URL}/${recursoAtualId}`, {
            method: "PUT", 
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            alert("Recurso atualizado com sucesso!");
            fecharModal();
            carregarRecursos(); 
        } else {
            alert("Erro ao atualizar recurso.");
        }
    } catch (error) {
        console.error("Erro na atualização:", error);
    }
}


async function excluirRecurso(id) {
    const confirmacao = confirm("Tem certeza que deseja excluir este recurso?");
    
    if (confirmacao) {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            if (response.ok) {
                alert("Recurso excluído!");
                carregarRecursos(); 
            } else {
                alert("Erro ao excluir.");
            }
        } catch (error) {
            console.error("Erro ao excluir:", error);
        }
    }
}


document.addEventListener("DOMContentLoaded", () => {
    loadMenu();       
    carregarRecursos(); 
});