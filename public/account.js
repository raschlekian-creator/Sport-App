const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

let profileData = {
    name: '', username: '', bio: '', sport: '',
    team: '', position: '', location: '', gamesPlayed: 0,
    memberSince: '', profile_image: ''
};

async function saveProfileToServer() {
    await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            bio:           profileData.bio,
            sport:         profileData.sport,
            team:          profileData.team,
            position:      profileData.position,
            location:      profileData.location,
            profile_image: profileData.profile_image
        })
    });
}

async function loadUserFromServer() {
    try {
        const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.status === 401) {
            localStorage.removeItem('token');
            window.location.href = 'login.html';
            return;
        }

        const data = await res.json();
        const p = data.profile || {};

        profileData.name          = data.username || '';
        profileData.username      = '@' + (data.username || '').toLowerCase().replace(/\s+/g, '_');
        profileData.memberSince   = data.created_at
            ? new Date(data.created_at).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
            : '';
        profileData.bio           = p.bio           || '';
        profileData.sport         = p.sport         || '';
        profileData.team          = p.team          || '';
        profileData.position      = p.position      || '';
        profileData.location      = p.location      || '';
        profileData.profile_image = p.profile_image || '';

        const evRes = await fetch('/api/events', { headers: { 'Authorization': `Bearer ${token}` } });
        const evs = await evRes.json();
        profileData.gamesPlayed = evs.filter(e => e.joined).length;

        updateProfileDisplay();
    } catch (err) {
        console.error('Fehler:', err);
    }
}

function updateProfileDisplay() {
    document.getElementById('displayName').textContent        = profileData.name        || '—';
    document.getElementById('displayUsername').textContent    = profileData.username     || '—';
    document.getElementById('displayBio').textContent         = profileData.bio          || 'Schreib was über dich...';
    document.getElementById('displaySport').textContent       = profileData.sport        || 'Dein Lieblingssport...';
    document.getElementById('displayTeam').textContent        = profileData.team         || 'Dein Verein';
    document.getElementById('displayPosition').textContent    = profileData.position     || 'Deine Position';
    document.getElementById('displayMemberSince').textContent = profileData.memberSince  || '—';
    document.getElementById('displayLocation').textContent    = profileData.location     || '📍 Standort';
    document.getElementById('displayGamesPlayed').textContent = profileData.gamesPlayed;

    // Profilbild — immer setzen, Placeholder wenn leer
    document.getElementById('profileImage').src = profileData.profile_image || 'https://via.placeholder.com/180';
}

// Modal öffnen
const modal = document.getElementById('editModal');
document.getElementById('editProfileBtn').addEventListener('click', () => {
    document.getElementById('editBio').value         = profileData.bio;
    document.getElementById('editSport').value       = profileData.sport;
    document.getElementById('editTeam').value        = profileData.team;
    document.getElementById('editPosition').value    = profileData.position;
    document.getElementById('editLocation').value    = profileData.location;
    document.getElementById('editGamesPlayed').value = profileData.gamesPlayed;
    modal.classList.add('active');
});

function closeModal() { modal.classList.remove('active'); }
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelBtn').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

// Profil speichern (Modal)
document.getElementById('saveBtn').addEventListener('click', async () => {
    profileData.bio      = document.getElementById('editBio').value;
    profileData.sport    = document.getElementById('editSport').value;
    profileData.team     = document.getElementById('editTeam').value;
    profileData.position = document.getElementById('editPosition').value;
    profileData.location = document.getElementById('editLocation').value;

    try {
        await saveProfileToServer();
        closeModal();
        updateProfileDisplay();
        showNotification('✅ Profil gespeichert!');
    } catch {
        alert('Serverfehler.');
    }
});

// Profilbild Upload
document.getElementById('imageUploadOverlay').addEventListener('click', () => document.getElementById('imageUpload').click());
document.getElementById('profileImage').addEventListener('click', () => document.getElementById('imageUpload').click());

document.getElementById('imageUpload').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
        profileData.profile_image = ev.target.result;

        // Sofort anzeigen
        document.getElementById('profileImage').src = ev.target.result;

        // In DB speichern
        try {
            await saveProfileToServer();
            showNotification('📷 Profilbild gespeichert!');
        } catch {
            showNotification('❌ Fehler beim Speichern.');
        }
    };
    reader.readAsDataURL(file);
});

function showNotification(msg) {
    const n = document.createElement('div');
    n.textContent = msg;
    n.style.cssText = `
        position:fixed; top:80px; right:20px;
        background:linear-gradient(135deg,#60a5fa,#3b82f6);
        color:white; padding:1rem 1.5rem; border-radius:12px;
        font-weight:600; box-shadow:0 8px 24px rgba(96,165,250,0.4); z-index:10000;
    `;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 3000);
}

// Navigation
document.getElementById('accountBtn').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
document.getElementById('homeBtn').addEventListener('click', () => window.location.href = 'home.html');
document.getElementById('makerBtn').addEventListener('click', () => window.location.href = 'create.html');
document.getElementById('chatBtn').addEventListener('click', () => window.location.href = 'Signup.html');
document.getElementById('settingsBtn').addEventListener('click', () => window.location.href = 'settings.html');
document.getElementById('topAccountBtn').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

loadUserFromServer();
