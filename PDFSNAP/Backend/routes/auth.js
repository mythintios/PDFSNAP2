const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Users file path
const USERS_FILE = path.join(__dirname, '..', 'users.json');

// Helper to read users
function readUsers() {
    if (!fs.existsSync(USERS_FILE)) {
        return [];
    }

    const data = fs.readFileSync(USERS_FILE);
    return JSON.parse(data);
}

// Helper to write users
function writeUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// === REGISTER ===
router.post('/register', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password required' });
    }

    const users = readUsers();

    if (users.find(u => u.email === email)) {
        return res.status(400).json({ message: 'User already exists' });
    }

    users.push({ email, password });
    writeUsers(users);

    res.json({ message: 'User registered' });
});

// === LOGIN ===
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    const users = readUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (!user || String(user.password).trim() !== String(password).trim()) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }      

    res.json({ email: user.email });
});

module.exports = router;

