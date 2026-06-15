document.querySelector("button[type='submit']").addEventListener("click", async (e) => {
    e.preventDefault();

    const email    = document.getElementById("email-input").value.trim();
    const password = document.getElementById("password-input").value;

    if (!email || !password) {
        alert("Bitte E-Mail und Passwort eingeben.");
        return;
    }

    try {
        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (res.ok && data.token) {
            localStorage.setItem("token", data.token);
            window.location.href = "home.html";
        } else {
            alert(data.message || "Login fehlgeschlagen.");
        }
    } catch (err) {
        alert("Serverfehler. Läuft der Server?");
    }
});