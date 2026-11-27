const router = require("express").Router();
const { Experience, User } = require("../models");
const { auth, wrap } = require("../middleware/auth");

router.get("/", auth, wrap(async (req, res) => res.json(await Experience.find().sort({ createdAt: -1 }).limit(60))));

router.post("/", auth, wrap(async (req, res) => {
  const { company, role, result, rounds, tips, anonymous } = req.body;
  if (!company || !rounds) return res.status(400).json({ error: "Company and a description of the rounds are required" });
  const u = await User.findById(req.user.id);
  res.json(await Experience.create({ user: u._id, author: anonymous ? "Anonymous" : u.name, company, role, result, rounds, tips }));
}));

// Owner or admin can delete
router.delete("/:id", auth, wrap(async (req, res) => {
  const e = await Experience.findById(req.params.id);
  if (e && (req.user.role === "admin" || String(e.user) === req.user.id)) await e.deleteOne();
  res.json({ ok: true });
}));

module.exports = router;
