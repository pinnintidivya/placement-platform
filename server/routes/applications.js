const router = require("express").Router();
const { Application } = require("../models");
const { auth, wrap } = require("../middleware/auth");

const pick = ({ company, role, status, deadline, notes }) => ({ company, role, status, deadline: deadline || undefined, notes });

router.get("/", auth, wrap(async (req, res) => {
  res.json(await Application.find({ user: req.user.id }).sort({ createdAt: -1 }));
}));

router.post("/", auth, wrap(async (req, res) => {
  if (!req.body.company) return res.status(400).json({ error: "Company name is required" });
  res.json(await Application.create({ ...pick(req.body), user: req.user.id }));
}));

// The { user } filter makes sure students can only edit their own applications
router.put("/:id", auth, wrap(async (req, res) => {
  res.json(await Application.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, pick(req.body), { new: true }));
}));

router.delete("/:id", auth, wrap(async (req, res) => {
  await Application.deleteOne({ _id: req.params.id, user: req.user.id });
  res.json({ ok: true });
}));

module.exports = router;
