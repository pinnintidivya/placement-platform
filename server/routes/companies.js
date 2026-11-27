const router = require("express").Router();
const { Company, Application, User } = require("../models");
const { auth, adminOnly, wrap } = require("../middleware/auth");

// "A;B" or "A,B" or an array -> ["A","B"]
const list = (v) => (Array.isArray(v) ? v : String(v || "").split(/[;,]/)).map((s) => s.trim()).filter(Boolean);
const build = (b) => ({
  name: b.name, role: b.role, package: b.package, description: b.description,
  deadline: b.deadline || undefined, driveDate: b.driveDate || undefined,
  minCgpa: Number(b.minCgpa) || 0, branches: list(b.branches),
  maxBacklogs: b.maxBacklogs === "" || b.maxBacklogs == null ? 0 : Number(b.maxBacklogs), rounds: list(b.rounds),
});

// Why a student can't apply. Empty array = eligible.
function reasonsFor(c, u) {
  if (u.cgpa == null || !u.branch) return ["Complete your profile first"];
  const r = [];
  if (u.cgpa < (c.minCgpa || 0)) r.push(`Needs CGPA ${c.minCgpa}+`);
  if (c.branches.length && !c.branches.some((b) => b.toLowerCase() === u.branch.toLowerCase())) r.push(`Open to ${c.branches.join(", ")} only`);
  if ((u.backlogs || 0) > (c.maxBacklogs || 0)) r.push(`Allows at most ${c.maxBacklogs || 0} backlogs`);
  return r;
}

router.get("/", auth, wrap(async (req, res) => {
  const [companies, u, mine] = await Promise.all([
    Company.find().sort({ deadline: 1 }), User.findById(req.user.id), Application.find({ user: req.user.id, companyId: { $ne: null } }),
  ]);
  const applied = new Set(mine.map((a) => String(a.companyId)));
  res.json(companies.map((c) => {
    const reasons = reasonsFor(c, u);
    return { ...c.toObject(), eligible: !reasons.length, reasons, applied: applied.has(String(c._id)) };
  }));
}));

router.post("/", auth, adminOnly, wrap(async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: "Company name is required" });
  res.json(await Company.create(build(req.body)));
}));

// Bulk upload: the browser reads the CSV file and sends the rows as JSON
router.post("/bulk", auth, adminOnly, wrap(async (req, res) => {
  const rows = (req.body.rows || []).filter((r) => r.name);
  if (!rows.length) return res.status(400).json({ error: "No valid rows found. Each row needs a company name." });
  await Company.insertMany(rows.map(build));
  res.json({ added: rows.length });
}));

router.post("/:id/apply", auth, wrap(async (req, res) => {
  const [c, u] = await Promise.all([Company.findById(req.params.id), User.findById(req.user.id)]);
  if (!c) return res.status(404).json({ error: "Company not found" });
  const reasons = reasonsFor(c, u);
  if (reasons.length) return res.status(400).json({ error: reasons.join(". ") });
  if (await Application.findOne({ user: u._id, companyId: c._id })) return res.status(400).json({ error: "You have already applied" });
  res.json(await Application.create({ user: u._id, companyId: c._id, company: c.name, role: c.role, status: "Applied", deadline: c.deadline }));
}));

// Admin: who applied to this company
router.get("/:id/applicants", auth, adminOnly, wrap(async (req, res) => {
  const apps = await Application.find({ companyId: req.params.id }).populate("user", "name email cgpa branch backlogs");
  res.json(apps.filter((a) => a.user).map((a) => ({ name: a.user.name, email: a.user.email, cgpa: a.user.cgpa, branch: a.user.branch, backlogs: a.user.backlogs, status: a.status })));
}));

router.delete("/:id", auth, adminOnly, wrap(async (req, res) => { await Company.deleteOne({ _id: req.params.id }); res.json({ ok: true }); }));

module.exports = router;
