const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../routes/auth');

const requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    console.warn('Authorization header missing or not Bearer');
    return res.status(401).json({ message: 'Unauthorized: token required' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (e) {
    // Log the verification error for debugging (do not log secrets)
    try {
      const decoded = jwt.decode(token);
      console.warn('JWT verification failed:', e.message, 'decoded payload:', decoded);
    } catch (dErr) {
      console.warn('JWT verification failed and token could not be decoded:', e.message);
    }
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'Forbidden' });
  next();
};

module.exports = { requireAuth, requireRole };

