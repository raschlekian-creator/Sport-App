const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

document.getElementById('settingsBtn').addEventListener('click', () => window.location.href = 'settings.html');
document.getElementById('topAccountBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('accountBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('homeBtn').addEventListener('click', () => window.location.href = 'home.html');
document.getElementById('makerBtn').addEventListener('click', () => window.location.href = 'create.html');
document.getElementById('chatBtn').addEventListener('click', () => window.location.href = 'Signup.html');

const dropdown = document.querySelector('.dropdown');
const dropdownToggle = document.querySelector('.dropdown-toggle');
dropdownToggle.addEventListener('click', () => dropdown.classList.toggle('active'));
document.addEventListener('click', (e) => { if (!dropdown.contains(e.target)) dropdown.classList.remove('active'); });

let activeSport = null;
document.querySelectorAll('.dropdown-item').forEach(item => {
    item.addEventListener('click', () => {
        activeSport = item.dataset.sport || null;
        dropdown.classList.remove('active');
        renderEvents(allEvents);
    });
});

const sportIcons = {
    volleyball: 'img/volleyball.png',
    fussball:   'img/football.png',
    rennen:     'img/running.png',
    basketball: 'img/basketball.png'
};

let allEvents = [];

async function loadEvents() {
    try {
        const res = await fetch('/api/events', { headers: { 'Authorization': `Bearer ${token}` } });
        allEvents = await res.json();
        renderEvents(allEvents);
    } catch { showEmpty(); }
}

function renderEvents(events) {
    const filtered = activeSport ? events.filter(ev => ev.sport === activeSport) : events;
    filtered.sort((a, b) => new Date(a.event_date) - new Date(b.event_date));

    const container  = document.getElementById('eventsContainer');
    const emptyState = document.getElementById('emptyState');
    container.innerHTML = '';
    if (filtered.length === 0) { showEmpty(); return; }
    emptyState.style.display = 'none';

    filtered.forEach(ev => {
        const date    = new Date(ev.event_date);
        const dateStr = date.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
        const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        const iconSrc = sportIcons[ev.sport] || 'img/all-sports.png';
        const count   = ev.participant_count || 0;
        const max     = ev.max_participants || 10;
        const isFull  = count >= max;
        const avatar  = ev.creator_image || 'https://via.placeholder.com/28';

        let btnHTML;
        if (ev.joined)   btnHTML = `<button class="join-btn joined" data-id="${ev.id}" data-action="leave">✓ Angemeldet</button>`;
        else if (isFull) btnHTML = `<button class="join-btn" disabled>Voll</button>`;
        else             btnHTML = `<button class="join-btn" data-id="${ev.id}" data-action="join">Anmelden</button>`;

        const card = document.createElement('div');
        card.className = 'event-card';
        card.innerHTML = `
            <div class="event-header">
                <img src="${iconSrc}" class="event-sport-icon" alt="sport">
                <span class="event-status ${isFull ? 'full' : ''}">${isFull ? 'Voll' : 'Offen'}</span>
            </div>
            <div class="event-title">${ev.title}</div>
            <div class="event-host">
                <img src="${avatar}" class="creator-avatar" alt="${ev.creator_name}">
                <span>${ev.creator_name || 'Unbekannt'}</span>
            </div>
            <div class="event-info">
                <div class="info-row"><img src="img/calender.png" class="info-icon-img">${dateStr} um ${timeStr} Uhr</div>
                <div class="info-row"><img src="img/location.png" class="info-icon-img">${ev.location || 'Kein Ort'}</div>
                ${ev.description ? `<div class="info-row"><img src="img/description.png" class="info-icon-img">${ev.description}</div>` : ''}
            </div>
            <div class="event-participants">
                <div class="participants-info">
                    <img src="img/participant.png" class="info-icon-img">
                    <span class="participants-count">${count}/${max}</span>
                    <span class="participants-text">Teilnehmer</span>
                </div>
                ${btnHTML}
            </div>
        `;

        card.addEventListener('click', (e) => {
            if (!e.target.closest('.join-btn')) window.location.href = `event.html?id=${ev.id}`;
        });
        container.appendChild(card);
    });

    document.querySelectorAll('.join-btn[data-id]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            try {
                const res = await fetch(`/api/events/${btn.dataset.id}/${btn.dataset.action}`, {
                    method: 'POST', headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) await loadEvents();
                else alert(data.message || 'Fehler');
            } catch { alert('Serverfehler.'); }
        });
    });
}

function showEmpty() {
    document.getElementById('eventsContainer').innerHTML = '';
    document.getElementById('emptyState').style.display = 'block';
}

loadEvents();
