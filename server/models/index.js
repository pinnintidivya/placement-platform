// All database collections (tables) in one file.
const mongoose = require("mongoose");
const { Schema } = mongoose;
const ref = (to) => ({ type: Schema.Types.ObjectId, ref: to });

const User = mongoose.model("User", new Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String, // stored as a bcrypt hash, never plain text
  role: { type: String, enum: ["student", "admin"], default: "student" },
  cgpa: Number, branch: String, backlogs: { type: Number, default: 0 }, // used for company eligibility
}, { timestamps: true }));

const Question = mongoose.model("Question", new Schema({
  topic: String, text: String, options: [String],
  answer: Number, // index of the correct option
  explanation: String,
  difficulty: { type: String, default: "Medium" }, // Easy | Medium | Hard
  source: String, // "bank" (from data/questions.js) or "admin" (added by coordinator)
}));

const Attempt = mongoose.model("Attempt", new Schema({
  user: ref("User"), topic: String, score: Number, total: Number,
}, { timestamps: true }));

const Application = mongoose.model("Application", new Schema({
  user: ref("User"), company: String, role: String,
  companyId: ref("Company"), // set when applied from the Companies page
  status: { type: String, enum: ["Wishlist", "Applied", "Test", "Interview", "Offer", "Rejected"], default: "Wishlist" },
  deadline: Date, notes: String,
}, { timestamps: true }));

const Company = mongoose.model("Company", new Schema({
  name: String, role: String, package: String, deadline: Date, driveDate: Date, description: String,
  minCgpa: { type: Number, default: 0 },
  branches: [String], // empty = open to all branches
  maxBacklogs: { type: Number, default: 0 }, // 0 = no backlogs allowed, 99 = any
  rounds: [String],
}, { timestamps: true }));

const Report = mongoose.model("Report", new Schema({ question: ref("Question"), user: ref("User"), reason: String }, { timestamps: true }));
const Announcement = mongoose.model("Announcement", new Schema({ title: String, body: String }, { timestamps: true }));

const Problem = mongoose.model("Problem", new Schema({
  slug: { type: String, unique: true }, title: String, difficulty: String, topic: String,
  statement: String, fn: String, starter: String,
  tests: [{ _id: false, input: Schema.Types.Mixed, expected: Schema.Types.Mixed }],
}));
const Solved = mongoose.model("Solved", new Schema({ user: ref("User"), slug: String }, { timestamps: true }));
Solved.schema.index({ user: 1, slug: 1 }, { unique: true });

const Experience = mongoose.model("Experience", new Schema({
  user: ref("User"), author: String, company: String, role: String,
  result: { type: String, enum: ["Selected", "Not selected", "Waiting"], default: "Waiting" },
  rounds: String, tips: String,
}, { timestamps: true }));

module.exports = { User, Question, Attempt, Application, Company, Report, Announcement, Problem, Solved, Experience };
