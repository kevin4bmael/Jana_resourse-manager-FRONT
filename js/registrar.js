const API_URL = "http://localhost:8080/auth/register";

document.getElementById("register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const matricula = document.getElementById("matricula").value;
    const nome = document.getElementById("nome").value;
    const email = document.getElementById("email").value;
    const senha = document.getElementById("senha").value;

    if (!matricula || !nome || !email || !senha) return alert("Por favor, preencha todos os campos!");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ matricula: parseInt(matricula), nome, email, senha })
        });

        const data = await response.json().catch(() => null);
        
        if (response.ok) {
            alert(data?.mensagem || "Cadastro realizado com sucesso!");
            window.location.href = "login.html";
        } else {
            alert(data?.erro || data?.message || "Erro ao realizar cadastro. Verifique os dados.");
        }
    } catch (error) {
        alert("Erro de conexão com o servidor. Verifique se o backend está rodando.");
    }
});