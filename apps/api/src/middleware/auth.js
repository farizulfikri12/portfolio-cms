const jwt = require('jsonwebtoken');
const config = require('../config');

function readToken(req) {
  if (req.cookies && req.cookies.token) return req.cookies.token;
  return null;
}

function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: { code: 'UNAUTH', message: 'Unauthorized' } });
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch (error) {
    return res.status(401).json({ error: { code: 'UNAUTH', message: 'Invalid token' } });
  }
}

module.exports = { requireAuth };
