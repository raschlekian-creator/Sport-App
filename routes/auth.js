const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Database = require("better-sqlite3");
const path = require("path");

const router = express.Router();
const db = new Database(path.join(__dirname, "../database.db"));
const SECRET = "MEIN_GEHEIMER_KEY";

router.post("/register", async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password)
        return res.status(400).json({ message: "Alle Felder ausfüllen." });

    try {
        const hash = await bcrypt.hash(password, 10);
        const result = db.prepare(`
            INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)
        `).run(username, email, hash);

        // Leeres Profil und Standard-Settings anlegen
        db.prepare(`INSERT INTO user_profiles (user_id) VALUES (?)`).run(result.lastInsertRowid);
        db.prepare(`INSERT INTO user_settings (user_id) VALUES (?)`).run(result.lastInsertRowid);

        res.json({ success: true });
    } catch (e) {
        if (e.message.includes("UNIQUE"))
            res.status(400).json({ message: "Email oder Username bereits vergeben." });
        else
            res.status(500).json({ message: "Serverfehler." });
    }
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password)
        return res.status(400).json({ message: "Email und Passwort eingeben." });

    const user = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
    if (!user) return res.status(401).json({ message: "User nicht gefunden." });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ message: "Passwort falsch." });

    const token = jwt.sign(
        { id: user.id, username: user.username, created_at: user.created_at },
        SECRET,
        { expiresIn: "7d" }
    );
    res.json({ token });
});

router.get("/me", (req, res) => {
    const h = req.headers.authorization;
    if (!h) return res.status(401).json({ message: "Kein Token." });
    try {
        const payload = jwt.verify(h.split(" ")[1], SECRET);
        const user = db.prepare(`SELECT id, username, email, created_at FROM users WHERE id = ?`).get(payload.id);
        const profile = db.prepare(`SELECT * FROM user_profiles WHERE user_id = ?`).get(payload.id) || {};
        const settings = db.prepare(`SELECT * FROM user_settings WHERE user_id = ?`).get(payload.id) || {};
        res.json({ ...user, profile, settings });
    } catch {
        res.status(401).json({ message: "Ungültiger Token." });
    }
});

// Profil updaten
router.put("/profile", (req, res) => {
    const h = req.headers.authorization;
    if (!h) return res.status(401).json({ message: "Kein Token." });
    try {
        const payload = jwt.verify(h.split(" ")[1], SECRET);
        const { bio, sport, team, position, location, profile_image } = req.body;

        // Upsert
        db.prepare(`
            INSERT INTO user_profiles (user_id, bio, sport, team, position, location, profile_image)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                bio = excluded.bio,
                sport = excluded.sport,
                team = excluded.team,
                position = excluded.position,
                location = excluded.location,
                profile_image = excluded.profile_image
        `).run(payload.id, bio || "", sport || "", team || "", position || "", location || "", profile_image || "");

        res.json({ success: true });
    } catch {
        res.status(401).json({ message: "Ungültiger Token." });
    }
});

// Settings updaten
router.put("/settings", (req, res) => {
    const h = req.headers.authorization;
    if (!h) return res.status(401).json({ message: "Kein Token." });
    try {
        const payload = jwt.verify(h.split(" ")[1], SECRET);
        const { language, profile_visibility, notifications_email, notifications_push, animations } = req.body;

        db.prepare(`
            INSERT INTO user_settings (user_id, language, profile_visibility, notifications_email, notifications_push, animations)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                language = excluded.language,
                profile_visibility = excluded.profile_visibility,
                notifications_email = excluded.notifications_email,
                notifications_push = excluded.notifications_push,
                animations = excluded.animations
        `).run(payload.id, language || "de", profile_visibility || "public",
               notifications_email ? 1 : 0, notifications_push ? 1 : 0, animations ? 1 : 0);

        res.json({ success: true });
    } catch {
        res.status(401).json({ message: "Ungültiger Token." });
    }
});

// GET /api/auth/user/:id — öffentliches Profil einer Person
router.get("/user/:id", (req, res) => {
    const userId = parseInt(req.params.id);
    const user = db.prepare(`SELECT id, username, created_at FROM users WHERE id = ?`).get(userId);
    if (!user) return res.status(404).json({ message: "User nicht gefunden." });
    const profile = db.prepare(`SELECT bio, sport, team, position, location, profile_image FROM user_profiles WHERE user_id = ?`).get(userId) || {};
    const eventCount = db.prepare(`SELECT COUNT(*) as c FROM event_participants WHERE user_id = ?`).get(userId).c;
    res.json({ ...user, profile, events_joined: eventCount });
});

module.exports = router;
