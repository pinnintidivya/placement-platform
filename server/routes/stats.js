const router = require("express").Router();
const mongoose = require("mongoose");
const { Attempt, Application, Question, Problem, Solved } = require("../models");
const { auth, wrap } = require("../middleware/auth");

const pct = (s, t) => (t ? Math.round((100 * s) / t) : 0);

// Everything the dashboard charts need for the logged-in student
router.get("/", auth, wrap(async (req, res) => {
  const uid = new mongoose.Types.ObjectId(req.user.id);
  const attempts = await Attempt.find({ user: uid }).sort({ createdAt: 1 });

  const byTopic = {};
  attempts.forEach((a) => {
    const t = (byTopic[a.topic] = byTopic[a.topic] || { topic: a.topic, score: 0, total: 0, attempts: 0 });
    t.score += a.score; t.total += a.total; t.attempts++;
  });
  const topics = Object.values(byTopic).map((t) => ({ topic: t.topic, percent: pct(t.score, t.total), attempts: t.attempts }));

  const last = attempts.slice(-10);
  const history = last.map((a, i) => ({ name: `Quiz ${attempts.length - last.length + i + 1}`, percent: pct(a.score, a.total), topic: a.topic }));

  const apps = await Application.find({ user: uid });
  const count = {};
  apps.forEach((a) => (count[a.status] = (count[a.status] || 0) + 1));

  // Readiness: 55% quiz average + 25% topics practised + 20% coding problems solved
  const allTopics = await Question.distinct("topic");
  const avg = topics.length ? topics.reduce((t, x) => t + x.percent, 0) / topics.length : 0;
  const [solvedDocs, totalProblems] = await Promise.all([Solved.find({ user: uid }), Problem.countDocuments()]);
  const coverage = allTopics.length ? (100 * topics.length) / allTopics.length : 0;
  const coding = totalProblems ? (100 * solvedDocs.length) / totalProblems : 0;
  const readiness = Math.round(0.55 * avg + 0.25 * coverage + 0.2 * coding);

  // Streak = consecutive days (counting today or yesterday) with a quiz or a solved problem
  const day = (d) => d.toISOString().slice(0, 10);
  const days = new Set([...attempts.map((a) => day(a.createdAt)), ...solvedDocs.map((x) => day(x.createdAt))]);
  let streak = 0; const cur = new Date();
  if (!days.has(day(cur))) cur.setDate(cur.getDate() - 1);
  while (days.has(day(cur))) { streak++; cur.setDate(cur.getDate() - 1); }

  res.json({
    topics, history, readiness, streak, solved: solvedDocs.length, totalProblems,
    status: Object.entries(count).map(([name, value]) => ({ name, value })),
    totalQuizzes: attempts.length, totalApplications: apps.length,
  });
}));

// Top 10 students by total correct answers
router.get("/leaderboard", auth, wrap(async (req, res) => {
  const rows = await Attempt.aggregate([
    { $group: { _id: "$user", score: { $sum: "$score" }, total: { $sum: "$total" }, quizzes: { $sum: 1 } } },
    { $sort: { score: -1 } }, { $limit: 10 },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "u" } },
  ]);
  res.json(rows.map((r) => ({ name: r.u[0]?.name || "Student", score: r.score, quizzes: r.quizzes, percent: pct(r.score, r.total) })));
}));

module.exports = router;
