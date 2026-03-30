const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authMiddleware: auth, adminMiddleware: admin } = require('../middlewares/auth');

router.get('/', auth, admin, async (req, res) => {
    console.log('Backend: Route hit: GET /api/users');
    console.log('Backend: User from token:', req.user?.email, 'Role:', req.user?.role);
    try {
        const [rows] = await db.execute('SELECT id, name, email, phone, role, created_at FROM users');
        console.log(`Backend: Found ${rows.length} users`);
        res.json(rows);
    } catch (err) {
        console.error('Backend: Error fetching users:', err);
        res.status(500).json({ error: 'Server error fetching users' });
    }
});

module.exports = router;
