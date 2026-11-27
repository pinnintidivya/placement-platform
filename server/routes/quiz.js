const router = require("express").Router();
const { Question, Attempt, Report } = require("../models");
const { auth, adminOnly, wrap } = require("../middleware/auth");

// The correct answer is NOT sent, so students can't cheat from the network tab.
const strip = (q) => ({ _id: q._id, text: q.text, options: q.options, topic: q.topic, difficulty: q.difficulty });

router.get("/topics", auth, wrap(async (req, res) => {
  res.json(await Question.aggregate([{ $group: { _id: "$topic", count: { $sum: 1 } } }, { $sort: { _id: 1 } }]));
}));

// 10 random questions of one topic, optionally filtered by ?difficulty=Easy|Medium|Hard
router.get("/questions/:topic", auth, wrap(async (req, res) => {
  const match = { topic: req.params.topic };
  if (req.query.difficulty) match.difficulty = req.query.difficulty;
  res.json((await Question.aggregate([{ $match: match }, { $sample: { size: 10 } }])).map(strip));
}));

// Mock test: 30 random questions from every topic
router.get("/mock", auth, wrap(async (req, res) => {
  res.json((await Question.aggregate([{ $sample: { size: 30 } }])).map(strip));
}));

// Marks the quiz on the server, saves the attempt, returns a full review
router.post("/submit", auth, wrap(async (req, res) => {
  const { topic, answers } = req.body; // answers = { questionId: chosenIndex (-1 if skipped) }
  const qs = await Question.find({ _id: { $in: Object.keys(answers || {}) } });
  let score = 0;
  const review = qs.map((q) => {
    const correct = answers[q._id] === q.answer;
    if (correct) score++;
    return { _id: q._id, topic: q.topic, text: q.text, options: q.options, chosen: answers[q._id], answer: q.answer, explanation: q.explanation, correct };
  });
  await Attempt.create({ user: req.user.id, topic, score, total: qs.length });
  res.json({ score, total: qs.length, review });
}));

// Students flag a wrong question
router.post("/report", auth, wrap(async (req, res) => {
  await Report.create({ question: req.body.questionId, user: req.user.id, reason: (req.body.reason || "").slice(0, 300) });
  res.json({ ok: true });
}));

router.get("/reports", auth, adminOnly, wrap(async (req, res) => {
  res.json(await Report.find().sort({ createdAt: -1 }).limit(50).populate("question", "text topic").populate("user", "name"));
}));
router.delete("/reports/:id", auth, adminOnly, wrap(async (req, res) => { await Report.deleteOne({ _id: req.params.id }); res.json({ ok: true }); }));

router.post("/questions", auth, adminOnly, wrap(async (req, res) => {
  const { topic, text, options, answer, explanation, difficulty } = req.body;
  if (!topic || !text || !Array.isArray(options) || options.length < 2 || answer == null)
    return res.status(400).json({ error: "Fill in the topic, question, options and correct answer" });
  res.json(await Question.create({ topic, text, options, answer, explanation, difficulty: difficulty || "Medium", source: "admin" }));
}));
router.delete("/questions/:id", auth, adminOnly, wrap(async (req, res) => { await Question.deleteOne({ _id: req.params.id }); res.json({ ok: true }); }));

module.exports = router;
