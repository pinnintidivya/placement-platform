const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { auth, adminOnly, wrap } = require("../middleware/auth");

const sign = (u) => jwt.sign({ id: u._id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: "7d" });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, cgpa: u.cgpa, branch: u.branch, backlogs: u.backlogs });

router.post("/signup", wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ error: "Enter your name, email and a password of 6+ characters" });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(400).json({ error: "This email is already registered" });
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.json({ token: sign(u), user: pub(u) });
}));

async function check(req) {
  const u = await User.findOne({ email: (req.body.email || "").toLowerCase() });
  return u && (await bcrypt.compare(req.body.password || "", u.password)) ? u : null;
}

router.post("/login", wrap(async (req, res) => {
  const u = await check(req);
  if (!u) return res.status(400).json({ error: "Wrong email or password" });
  res.json({ token: sign(u), user: pub(u) });
}));

// Separate door for the placement coordinator. Students get a 403 here.
router.post("/admin-login", wrap(async (req, res) => {
  const u = await check(req);
  if (!u) return res.status(400).json({ error: "Wrong email or password" });
  if (u.role !== "admin") return res.status(403).json({ error: "This account is not a coordinator account" });
  res.json({ token: sign(u), user: pub(u) });
}));

// An existing admin can create more coordinator accounts
router.post("/coordinator", auth, adminOnly, wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ error: "Enter a name, email and a password of 6+ characters" });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(400).json({ error: "This email is already registered" });
  await User.create({ name, email, password: await bcrypt.hash(password, 10), role: "admin" });
  res.json({ ok: true });
}));

router.get("/me", auth, wrap(async (req, res) => res.json(pub(await User.findById(req.user.id)))));

router.put("/profile", auth, wrap(async (req, res) => {
  const { cgpa, branch, backlogs } = req.body;
  const c = Number(cgpa);
  if (!(c >= 0 && c <= 10) || !branch) return res.status(400).json({ error: "Enter a CGPA between 0 and 10 and choose your branch" });
  const u = await User.findByIdAndUpdate(req.user.id, { cgpa: c, branch, backlogs: Number(backlogs) || 0 }, { new: true });
  res.json(pub(u));
}));

module.exports = router;
