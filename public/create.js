// Navigation
document.getElementById('settingsBtn').addEventListener('click', () => window.location.href = 'settings.html');
document.getElementById('loginBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('accountBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('homeBtn').addEventListener('click', () => window.location.href = 'home.html');
document.getElementById('makerBtn').addEventListener('click', () => window.location.href = 'create.html');
document.getElementById('chatBtn').addEventListener('click', () => window.location.href = 'Signup.html');

// Login-Check
const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

// Minimum Datum auf heute
document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('date');
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;
});

// Sportart-Auswahl
document.querySelectorAll('.sport-option').forEach(option => {
    option.addEventListener('click', () => {
        document.querySelectorAll('.sport-option').forEach(o => o.classList.remove('selected'));
        option.classList.add('selected');
        option.querySelector('input[type="radio"]').checked = true;
    });
});

// Teilnehmer +/-
function changeParticipants(change) {
    const input = document.getElementById('maxParticipants');
    let value = parseInt(input.value) || 10;
    value = Math.min(50, Math.max(2, value + change));
    input.value = value;
}

// Form Submit
document.getElementById('createActivityForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const sportInput = document.querySelector('input[name="sport"]:checked');
    if (!sportInput) {
        alert('Bitte eine Sportart auswählen.');
        return;
    }

    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;

    const eventData = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value || '',
        location: document.getElementById('location').value,
        event_date: `${date}T${time}`,
        sport: sportInput.value
    };

    try {
        const res = await fetch('/api/events', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(eventData)
        });

        const data = await res.json();

        if (res.ok && data.success) {
            document.getElementById('successMessage').classList.add('show');
            setTimeout(() => window.location.href = 'home.html', 2000);
        } else {
            alert(data.message || 'Event konnte nicht erstellt werden.');
        }
    } catch (err) {
        alert('Serverfehler. Läuft der Server?');
    }
});

function goBack() {
    window.history.back();
}