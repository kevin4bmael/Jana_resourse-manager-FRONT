const API_URL = "http://localhost:8080/auth/login";

if (localStorage.getItem("token")) window.location.href = "dashboard.html";

document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const senha = document.getElementById("senha").value;
    
    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, senha })
        });

        if (!response.ok) return alert((await response.json()).erro || "Falha no login.");
        
        const { token, id, nome, email: emailResp, perfil } = await response.json();
        if (!token) return alert("Erro: Token não recebido.");
        
        localStorage.setItem("token", token);
        localStorage.setItem("userData", JSON.stringify({ id, nome, email: emailResp, perfil }));
        window.location.href = "dashboard.html";
    } catch (error) {
        alert("Erro de conexão.");
    }
});