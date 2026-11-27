const jwt = require("jsonwebtoken");

// Lets async route handlers send their errors to the error handler in server.js
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Checks the login token sent by the browser in the Authorization header
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Please log in again" });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role === "admin") return next();
  res.status(403).json({ error: "Admins only" });
}

module.exports = { auth, adminOnly, wrap };
