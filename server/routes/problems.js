const router = require("express").Router();
const { Problem, Solved } = require("../models");
const { auth, wrap } = require("../middleware/auth");

router.get("/", auth, wrap(async (req, res) => {
  const [list, solved] = await Promise.all([Problem.find({}, "slug title difficulty topic").sort({ _id: 1 }), Solved.find({ user: req.user.id })]);
  const done = new Set(solved.map((s) => s.slug));
  res.json(list.map((p) => ({ ...p.toObject(), solved: done.has(p.slug) })));
}));

// One problem per day for everybody (changes at midnight UTC)
router.get("/daily/today", auth, wrap(async (req, res) => {
  const list = await Problem.find({}, "slug title difficulty").sort({ _id: 1 });
  if (!list.length) return res.json(null);
  res.json(list[Math.floor(Date.now() / 86400000) % list.length]);
}));

router.get("/:slug", auth, wrap(async (req, res) => {
  const p = await Problem.findOne({ slug: req.params.slug });
  if (!p) return res.status(404).json({ error: "Problem not found" });
  res.json(p);
}));

// The browser runs the tests and reports success. Fine for practice, not for exams.
router.post("/:slug/solved", auth, wrap(async (req, res) => {
  await Solved.updateOne({ user: req.user.id, slug: req.params.slug }, { $setOnInsert: { user: req.user.id, slug: req.params.slug } }, { upsert: true });
  res.json({ ok: true });
}));

module.exports = router;
