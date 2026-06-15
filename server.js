const express = require("express");
const path = require("path");

const authRoutes = require("./routes/auth");
const eventRoutes = require("./routes/events");

const app = express();

// Middleware — 10MB limit für Profilbilder (Base64)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// STATIC FRONTEND
app.use(express.static(path.join(__dirname, "public")));

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);

// STARTSEITE
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "login.html"));
});

// SERVER START
app.listen(3000, () => {
    console.log("Server läuft auf Port 3000");
});