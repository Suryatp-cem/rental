const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
        console.log('Auth Middleware: No token provided');
        return res.status(401).json({ error: 'No token, authorization denied' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        console.log('Auth Middleware: User authorized:', decoded.email, 'Role:', decoded.role);
        next();
    } catch (err) {
        console.log('Auth Middleware: Token verification failed');
        res.status(401).json({ error: 'Token is not valid' });
    }
};

const adminMiddleware = (req, res, next) => {
    if (req.user && req.user.role === 'ADMIN') {
        console.log('Admin Middleware: Access granted for:', req.user.email);
        next();
    } else {
        console.log('Admin Middleware: Access denied for:', req.user?.email || 'Unknown', 'Role:', req.user?.role || 'None');
        res.status(403).json({ error: 'Access denied. Admins only.' });
    }
};

module.exports = { authMiddleware, adminMiddleware };
