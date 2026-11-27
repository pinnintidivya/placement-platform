const router = require("express").Router();
const { Announcement } = require("../models");
const { auth, adminOnly, wrap } = require("../middleware/auth");

router.get("/", auth, wrap(async (req, res) => res.json(await Announcement.find().sort({ createdAt: -1 }).limit(5))));
router.post("/", auth, adminOnly, wrap(async (req, res) => {
  if (!req.body.title) return res.status(400).json({ error: "Add a title" });
  res.json(await Announcement.create({ title: req.body.title, body: req.body.body }));
}));
router.delete("/:id", auth, adminOnly, wrap(async (req, res) => { await Announcement.deleteOne({ _id: req.params.id }); res.json({ ok: true }); }));

module.exports = router;
