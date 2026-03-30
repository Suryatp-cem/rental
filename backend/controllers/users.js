const db = require('../config/db');

exports.getAllUsers = async (req, res) => {
    console.log('Backend: Fetching all users... Requested by:', req.user?.email, 'Role:', req.user?.role);
    try {
        const [rows] = await db.execute('SELECT id, name, email, phone, role, created_at FROM users');
        console.log(`Backend: Found ${rows.length} users`);
        res.json(rows);
    } catch (err) {
        console.error('Backend Error fetching users:', err);
        res.status(500).json({ error: 'Server error fetching users' });
    }
};

