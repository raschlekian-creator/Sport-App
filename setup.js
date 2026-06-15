const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "database.db"));

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
        user_id INTEGER PRIMARY KEY,
        bio TEXT DEFAULT '',
        sport TEXT DEFAULT '',
        team TEXT DEFAULT '',
        position TEXT DEFAULT '',
        location TEXT DEFAULT '',
        profile_image TEXT DEFAULT '',
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS user_settings (
        user_id INTEGER PRIMARY KEY,
        language TEXT DEFAULT 'de',
        profile_visibility TEXT DEFAULT 'public',
        notifications_email INTEGER DEFAULT 1,
        notifications_push INTEGER DEFAULT 0,
        animations INTEGER DEFAULT 1,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        creator_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        location TEXT DEFAULT '',
        event_date DATETIME NOT NULL,
        sport TEXT DEFAULT '',
        max_participants INTEGER DEFAULT 10,
        FOREIGN KEY (creator_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS event_participants (
        event_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (event_id, user_id),
        FOREIGN KEY (event_id) REFERENCES events(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
`);

// Migrations: Spalten nachrüsten falls DB schon existiert
const migrations = [
    `ALTER TABLE events ADD COLUMN sport TEXT DEFAULT ''`,
    `ALTER TABLE events ADD COLUMN max_participants INTEGER DEFAULT 10`,
];
migrations.forEach(sql => {
    try { db.exec(sql); } catch {}
});

console.log("✅ Datenbank bereit!");
db.close();
