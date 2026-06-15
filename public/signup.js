document.getElementById("submit-btn").addEventListener("click", async (e) => {
    e.preventDefault();

    const username = document.getElementById("firstname-input").value.trim();
    const email    = document.getElementById("email-input").value.trim();
    const password = document.getElementById("password-input").value;
    const repeat   = document.getElementById("repeat-passwort-input").value;

    if (!username || !email || !password) {
        alert("Bitte alle Felder ausfüllen.");
        return;
    }

    if (password !== repeat) {
        alert("Passwörter stimmen nicht überein.");
        return;
    }

    try {
        const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, email, password })
        });

        const data = await res.json();

        if (res.ok && data.success) {
            window.location.href = "login.html";
        } else {
            alert(data.message || "Registrierung fehlgeschlagen.");
        }
    } catch (err) {
        alert("Serverfehler. Läuft der Server?");
    }
});