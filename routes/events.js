const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");
const jwt = require("jsonwebtoken");

const router = express.Router();
const db = new Database(path.join(__dirname, "../database.db"));
const SECRET = "MEIN_GEHEIMER_KEY";

function getUser(req) {
    const h = req.headers.authorization;
    if (!h) return null;
    try { return jwt.verify(h.split(" ")[1], SECRET); } catch { return null; }
}

// GET alle Events
router.get("/", (req, res) => {
    const user = getUser(req);
    const events = db.prepare(`
        SELECT events.*,
               users.username as creator_name,
               up.profile_image as creator_image,
               COUNT(ep.user_id) as participant_count
        FROM events
        LEFT JOIN users ON events.creator_id = users.id
        LEFT JOIN user_profiles up ON users.id = up.user_id
        LEFT JOIN event_participants ep ON events.id = ep.event_id
        GROUP BY events.id
        ORDER BY events.event_date ASC
    `).all();

    const result = events.map(ev => {
        let joined = false;
        if (user) {
            joined = !!db.prepare(`SELECT 1 FROM event_participants WHERE event_id = ? AND user_id = ?`).get(ev.id, user.id);
        }
        return { ...ev, joined };
    });

    res.json(result);
});

// GET einzelnes Event mit Teilnehmern + Profilbild
router.get("/:id", (req, res) => {
    const user = getUser(req);
    const eventId = parseInt(req.params.id);

    const event = db.prepare(`
        SELECT events.*,
               users.username as creator_name,
               users.id as creator_id,
               up.profile_image as creator_image,
               up.sport as creator_sport,
               COUNT(ep.user_id) as participant_count
        FROM events
        LEFT JOIN users ON events.creator_id = users.id
        LEFT JOIN user_profiles up ON users.id = up.user_id
        LEFT JOIN event_participants ep ON events.id = ep.event_id
        WHERE events.id = ?
        GROUP BY events.id
    `).get(eventId);

    if (!event) return res.status(404).json({ message: "Event nicht gefunden." });

    const participants = db.prepare(`
        SELECT users.id, users.username, up.profile_image, up.sport, up.position
        FROM event_participants ep
        JOIN users ON ep.user_id = users.id
        LEFT JOIN user_profiles up ON users.id = up.user_id
        WHERE ep.event_id = ?
        ORDER BY ep.joined_at ASC
    `).all(eventId);

    let joined = false;
    if (user) {
        joined = !!db.prepare(`SELECT 1 FROM event_participants WHERE event_id = ? AND user_id = ?`).get(eventId, user.id);
    }

    res.json({ ...event, participants, joined });
});

// POST neues Event
router.post("/", (req, res) => {
    const user = getUser(req);
    if (!user) return res.status(401).json({ message: "Nicht eingeloggt." });

    const { title, description, location, event_date, sport, max_participants } = req.body;
    if (!title || !event_date) return res.status(400).json({ message: "Pflichtfelder fehlen." });

    try {
        db.prepare(`
            INSERT INTO events (creator_id, title, description, location, event_date, sport, max_participants)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(user.id, title, description || "", location || "", event_date, sport || "", max_participants || 10);
        res.json({ success: true });
    } catch {
        res.status(500).json({ message: "Serverfehler." });
    }
});

// POST join
router.post("/:id/join", (req, res) => {
    const user = getUser(req);
    if (!user) return res.status(401).json({ message: "Nicht eingeloggt." });

    const eventId = parseInt(req.params.id);
    const event = db.prepare(`SELECT * FROM events WHERE id = ?`).get(eventId);
    if (!event) return res.status(404).json({ message: "Event nicht gefunden." });

    const already = db.prepare(`SELECT 1 FROM event_participants WHERE event_id = ? AND user_id = ?`).get(eventId, user.id);
    if (already) return res.status(400).json({ message: "Du bist bereits angemeldet." });

    const count = db.prepare(`SELECT COUNT(*) as c FROM event_participants WHERE event_id = ?`).get(eventId).c;
    if (count >= event.max_participants) return res.status(400).json({ message: "Event ist bereits voll." });

    db.prepare(`INSERT INTO event_participants (event_id, user_id) VALUES (?, ?)`).run(eventId, user.id);
    res.json({ success: true });
});

// POST leave
router.post("/:id/leave", (req, res) => {
    const user = getUser(req);
    if (!user) return res.status(401).json({ message: "Nicht eingeloggt." });
    db.prepare(`DELETE FROM event_participants WHERE event_id = ? AND user_id = ?`).run(parseInt(req.params.id), user.id);
    res.json({ success: true });
});

module.exports = router;
