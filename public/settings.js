const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

// Navigation
document.getElementById('accountBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('homeBtn').addEventListener('click', () => window.location.href = 'home.html');
document.getElementById('makerBtn').addEventListener('click', () => window.location.href = 'create.html');
document.getElementById('chatBtn').addEventListener('click', () => window.location.href = 'Signup.html');
document.getElementById('logoutBtn').addEventListener('click', () => {
    if (confirm('Möchtest du dich wirklich abmelden?')) {
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    }
});

function toggleSwitch(el) {
    el.classList.toggle('active');
}

// Einstellungen vom Server laden und anzeigen
async function loadSettings() {
    try {
        const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        const s = data.settings || {};

        // Toggles setzen
        setToggle('toggle-notifications_email', s.notifications_email);
        setToggle('toggle-notifications_push',  s.notifications_push);
        setToggle('toggle-animations',           s.animations !== 0);

        // Selects setzen
        setSelect('select-language',            s.language || 'de');
        setSelect('select-profile_visibility',  s.profile_visibility || 'public');

    } catch (err) {
        console.error('Fehler beim Laden der Einstellungen:', err);
    }
}

function setToggle(id, isActive) {
    const el = document.getElementById(id);
    if (!el) return;
    if (isActive) el.classList.add('active');
    else el.classList.remove('active');
}

function setSelect(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = value;
}

// Einstellungen speichern
document.getElementById('saveSettingsBtn').addEventListener('click', async () => {
    const settings = {
        language:              document.getElementById('select-language').value,
        profile_visibility:    document.getElementById('select-profile_visibility').value,
        notifications_email:   document.getElementById('toggle-notifications_email').classList.contains('active'),
        notifications_push:    document.getElementById('toggle-notifications_push').classList.contains('active'),
        animations:            document.getElementById('toggle-animations').classList.contains('active'),
    };

    try {
        const res = await fetch('/api/auth/settings', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(settings)
        });

        if (res.ok) {
            showNotification('✅ Einstellungen gespeichert!');
        } else {
            const data = await res.json();
            alert(data.message || 'Fehler beim Speichern.');
        }
    } catch {
        alert('Serverfehler.');
    }
});

function showNotification(msg) {
    const n = document.createElement('div');
    n.textContent = msg;
    n.style.cssText = `
        position:fixed; top:20px; right:20px;
        background:linear-gradient(135deg,#60a5fa,#3b82f6);
        color:white; padding:1rem 1.5rem; border-radius:12px;
        font-weight:600; box-shadow:0 8px 24px rgba(96,165,250,0.4);
        z-index:10000;
    `;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 3000);
}

loadSettings();
