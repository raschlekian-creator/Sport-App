const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

// Event-ID aus URL lesen
const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');
if (!eventId) window.location.href = 'home.html';

const sportIcons = { volleyball: 'img/volleyball.png', fussball: 'img/football.png', rennen: 'img/running.png', basketball: 'img/basketball.png' };

// Navigation
document.getElementById('backBtn').addEventListener('click', () => window.location.href = 'home.html');
document.getElementById('settingsBtn').addEventListener('click', () => window.location.href = 'settings.html');
document.getElementById('topAccountBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('accountBtn').addEventListener('click', () => window.location.href = 'account.html');
document.getElementById('homeBtn').addEventListener('click', () => window.location.href = 'home.html');
document.getElementById('makerBtn').addEventListener('click', () => window.location.href = 'create.html');
document.getElementById('chatBtn').addEventListener('click', () => window.location.href = 'Signup.html');

let eventData = null;

async function loadEvent() {
    try {
        const res = await fetch(`/api/events/${eventId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) { window.location.href = 'home.html'; return; }

        eventData = await res.json();
        renderEvent(eventData);
    } catch (err) {
        console.error(err);
        window.location.href = 'home.html';
    }
}

function renderEvent(ev) {
    const date    = new Date(ev.event_date);
    const dateStr = date.toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    const timeStr = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const iconSrc = sportIcons[ev.sport] || 'img/all-sports.png';
    const count   = ev.participant_count || 0;
    const max     = ev.max_participants || 10;
    const isFull  = count >= max;

    document.title = ev.title + ' – Sports';

    // Hero
    document.getElementById('heroIcon').src = iconSrc;
    document.getElementById('heroTitle').textContent  = ev.title;
    document.getElementById('heroMeta').textContent   = `${ev.sport ? ev.sport.charAt(0).toUpperCase() + ev.sport.slice(1) : 'Sport'} · ${ev.creator_name}`;
    const badge = document.getElementById('heroBadge');
    badge.textContent = isFull ? 'Voll' : 'Offen';
    if (isFull) badge.classList.add('full');

    // Details
    document.getElementById('detailDate').textContent         = `${dateStr} um ${timeStr} Uhr`;
    document.getElementById('detailLocation').textContent     = ev.location || 'Kein Ort angegeben';
    document.getElementById('detailParticipants').textContent = `${count} von ${max} Plätzen belegt`;
    document.getElementById('detailDescription').textContent  = ev.description || 'Keine Beschreibung';

    // Join Button
    renderJoinBtn(ev.joined, isFull);

    // Ersteller
    document.getElementById('creatorImg').src    = ev.creator_image || 'https://via.placeholder.com/60';
    document.getElementById('creatorName').textContent  = ev.creator_name || '—';
    document.getElementById('creatorSport').textContent = ev.creator_sport || 'Kein Sport angegeben';
    document.getElementById('creatorCard').onclick = () => openUserOverlay(ev.creator_id);

    // Teilnehmerliste
    renderParticipants(ev.participants || []);
}

function renderJoinBtn(joined, isFull) {
    const btn = document.getElementById('joinBtn');
    if (joined) {
        btn.textContent = '✓ Angemeldet — klicken zum Abmelden';
        btn.className = 'join-btn-big joined';
        btn.disabled = false;
    } else if (isFull) {
        btn.textContent = 'Event ist voll';
        btn.className = 'join-btn-big';
        btn.disabled = true;
    } else {
        btn.textContent = 'Jetzt anmelden';
        btn.className = 'join-btn-big';
        btn.disabled = false;
    }
}

document.getElementById('joinBtn').addEventListener('click', async () => {
    if (!eventData) return;
    const action = eventData.joined ? 'leave' : 'join';
    try {
        const res = await fetch(`/api/events/${eventId}/${action}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
            await loadEvent();
        } else {
            alert(data.message || 'Fehler');
        }
    } catch { alert('Serverfehler.'); }
});

function renderParticipants(participants) {
    const list = document.getElementById('participantsList');
    if (participants.length === 0) {
        list.innerHTML = '<div class="empty-participants">Noch niemand angemeldet.</div>';
        return;
    }
    list.innerHTML = participants.map(p => `
        <div class="person-card" onclick="openUserOverlay(${p.id})">
            <img class="person-avatar" src="${p.profile_image || 'https://via.placeholder.com/50'}" alt="${p.username}">
            <div class="person-info">
                <div class="person-name">${p.username}</div>
                <div class="person-sub">${p.sport || ''}${p.position ? ' · ' + p.position : ''}</div>
            </div>
        </div>
    `).join('');
}

// User-Profil Overlay
async function openUserOverlay(userId) {
    try {
        const res = await fetch(`/api/auth/user/${userId}`);
        const u = await res.json();
        const p = u.profile || {};

        document.getElementById('overlayAvatar').src    = p.profile_image || 'https://via.placeholder.com/100';
        document.getElementById('overlayName').textContent     = u.username || '—';
        document.getElementById('overlayUsername').textContent = '@' + (u.username || '').toLowerCase().replace(/\s+/g, '_');
        document.getElementById('overlaySport').textContent    = p.sport    || '—';
        document.getElementById('overlayTeam').textContent     = p.team     || '—';
        document.getElementById('overlayPosition').textContent = p.position || '—';
        document.getElementById('overlayLocation').textContent = p.location || '—';
        document.getElementById('overlayMember').textContent   = u.created_at
            ? new Date(u.created_at).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
            : '—';
        document.getElementById('overlayEvents').textContent   = u.events_joined || 0;
        document.getElementById('overlayBio').textContent      = p.bio || '';
        document.getElementById('overlayBio').style.display    = p.bio ? 'block' : 'none';

        document.getElementById('profileOverlay').classList.add('active');
    } catch (err) {
        console.error('Fehler beim Laden des Profils:', err);
    }
}

document.getElementById('overlayClose').addEventListener('click', () => {
    document.getElementById('profileOverlay').classList.remove('active');
});
document.getElementById('profileOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('profileOverlay')) {
        document.getElementById('profileOverlay').classList.remove('active');
    }
});

loadEvent();
