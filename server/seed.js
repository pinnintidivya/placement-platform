// Run with: npm run seed
// - creates the admin account (once)
// - REPLACES the built-in question bank (questions added by the admin are kept)
// - REPLACES the coding problems
require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User, Question, Problem } = require("./models");
const bank = require("./data/questions");
const problems = require("./data/problems.json");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const email = (process.env.ADMIN_EMAIL || "admin@placement.com").toLowerCase();
  if (!(await User.findOne({ email }))) {
    await User.create({ name: "Admin", email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD || "Admin@12345", 10), role: "admin" });
    console.log("Admin created:", email);
  } else console.log("Admin already exists:", email);

  await Question.deleteMany({ source: { $ne: "admin" } });
  const docs = [];
  for (const [topic, qs] of Object.entries(bank))
    qs.forEach(([text, options, answer, explanation], i) =>
      docs.push({ topic, text, options, answer, explanation, difficulty: i < 7 ? "Easy" : i < 15 ? "Medium" : "Hard", source: "bank" }));
  await Question.insertMany(docs);
  console.log(`Question bank loaded: ${docs.length} questions in ${Object.keys(bank).length} subjects`);
  await Problem.deleteMany({});
  await Problem.insertMany(problems);
  console.log(`Coding problems loaded: ${problems.length}`);
  process.exit(0);
})().catch((e) => { console.log("Seed error:", e.message); process.exit(1); });
