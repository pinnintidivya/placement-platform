import { useEffect, useState } from "react";
import { api } from "../api.js";
import { parseCSV, toCSV, download } from "../utils.js";

const TEMPLATE = [
  ["name", "role", "package", "deadline", "driveDate", "minCgpa", "branches", "maxBacklogs", "rounds", "description"],
  ["TCS", "Ninja Developer", "3.6 LPA", "2026-12-20", "2026-12-28", "6", "CSE;IT;ECE", "0", "Online test;Technical interview;HR", "Open to all with 60% throughout"],
];
const emptyCompany = { name: "", role: "", package: "", deadline: "", driveDate: "", minCgpa: "", branches: "", maxBacklogs: "0", rounds: "", description: "" };

export default function Admin({ user }) {
  const [msg, setMsg] = useState("");
  const [c, setC] = useState(emptyCompany);
  const [ann, setAnn] = useState({ title: "", body: "" });
  const [q, setQ] = useState({ topic: "", text: "", o: ["", "", "", ""], answer: 0, difficulty: "Medium", explanation: "" });
  const [coord, setCoord] = useState({ name: "", email: "", password: "" });
  const [companies, setCompanies] = useState([]);
  const [applicants, setApplicants] = useState(null);
  const [reports, setReports] = useState([]);

  const loadReports = () => api("/quiz/reports").then(setReports).catch(() => {});
  useEffect(() => { api("/companies").then(setCompanies).catch(() => {}); loadReports(); }, []);

  if (user.role !== "admin") return <p className="error">This page is only for the placement coordinator.</p>;

  const run = async (fn, ok) => { try { await fn(); setMsg(ok); } catch (e) { setMsg(e.message); } };
  const field = (obj, set, k, ph, type = "text") => <input type={type} placeholder={ph} value={obj[k]} onChange={(e) => set({ ...obj, [k]: e.target.value })} />;

  const addCompany = (e) => { e.preventDefault(); run(async () => { await api("/companies", { method: "POST", body: c }); setC(emptyCompany); setCompanies(await api("/companies")); }, "Company posted."); };
  const addAnn = (e) => { e.preventDefault(); run(async () => { await api("/announcements", { method: "POST", body: ann }); setAnn({ title: "", body: "" }); }, "Announcement sent to all students."); };
  const addCoord = (e) => { e.preventDefault(); run(async () => { await api("/auth/coordinator", { method: "POST", body: coord }); setCoord({ name: "", email: "", password: "" }); }, "Coordinator account created."); };
  const addQ = (e) => {
    e.preventDefault();
    run(() => api("/quiz/questions", { method: "POST", body: { ...q, options: q.o.filter(Boolean), answer: Number(q.answer) } }).then(() => setQ({ ...q, text: "", o: ["", "", "", ""], explanation: "" })), "Question added.");
  };

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    run(async () => {
      const rows = parseCSV(await file.text());
      const r = await api("/companies/bulk", { method: "POST", body: { rows } });
      setCompanies(await api("/companies"));
      setMsg(`${r.added} companies uploaded.`);
    }, "");
    e.target.value = "";
  }

  async function showApplicants(id) {
    if (!id) return setApplicants(null);
    const rows = await api(`/companies/${id}/applicants`);
    setApplicants({ id, rows, name: companies.find((x) => x._id === id)?.name });
  }

  return (
    <>
      <h1>Coordinator dashboard</h1>
      {msg && <p className="lead">{msg}</p>}

      <section className="panel">
        <h3>Upload companies in bulk</h3>
        <p className="muted">Fill the template in Excel, save it as CSV, and upload it. Use ; between branches and rounds. Dates are YYYY-MM-DD. maxBacklogs: 0 means none allowed, 99 means any.</p>
        <button className="ghost" onClick={() => download("companies-template.csv", toCSV(TEMPLATE))}>Download template</button>{" "}
        <input type="file" accept=".csv" onChange={upload} style={{ width: "auto" }} />
      </section>

      <div className="grid">
        <form className="panel stack" onSubmit={addCompany}>
          <h3>Post one company</h3>
          {field(c, setC, "name", "Company name")}{field(c, setC, "role", "Role")}{field(c, setC, "package", "Package (for example 6 LPA)")}
          {field(c, setC, "minCgpa", "Minimum CGPA", "number")}{field(c, setC, "branches", "Branches (for example CSE;IT) or blank for all")}
          {field(c, setC, "maxBacklogs", "Max backlogs (0 = none, 99 = any)", "number")}{field(c, setC, "rounds", "Rounds (for example Online test;Interview;HR)")}
          <label>Apply by{field(c, setC, "deadline", "", "date")}</label>
          <label>Drive date{field(c, setC, "driveDate", "", "date")}</label>
          <textarea placeholder="Other details" value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} />
          <button>Post company</button>
        </form>

        <div>
          <form className="panel stack" onSubmit={addAnn}>
            <h3>Send an announcement</h3>
            {field(ann, setAnn, "title", "Title")}
            <textarea placeholder="Message" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} />
            <button>Send to all students</button>
          </form>
          <form className="panel stack" onSubmit={addCoord}>
            <h3>Create a coordinator account</h3>
            {field(coord, setCoord, "name", "Name")}{field(coord, setCoord, "email", "Email", "email")}{field(coord, setCoord, "password", "Password (6+ characters)", "password")}
            <button>Create coordinator</button>
          </form>
        </div>
      </div>

      <section className="panel">
        <h3>Who applied</h3>
        <select onChange={(e) => showApplicants(e.target.value)} defaultValue="">
          <option value="">Choose a company</option>
          {companies.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
        </select>
        {applicants && (applicants.rows.length ? (
          <>
            <table style={{ marginTop: 12 }}>
              <thead><tr><th>Name</th><th>Email</th><th>CGPA</th><th>Branch</th><th>Backlogs</th><th>Stage</th></tr></thead>
              <tbody>{applicants.rows.map((r, i) => <tr key={i}><td>{r.name}</td><td>{r.email}</td><td>{r.cgpa}</td><td>{r.branch}</td><td>{r.backlogs}</td><td>{r.status}</td></tr>)}</tbody>
            </table>
            <p><button onClick={() => download(`${applicants.name}-applicants.csv`, toCSV([["Name", "Email", "CGPA", "Branch", "Backlogs", "Stage"], ...applicants.rows.map((r) => [r.name, r.email, r.cgpa, r.branch, r.backlogs, r.status])]))}>Download as CSV (opens in Excel)</button></p>
          </>
        ) : <p className="muted">No applications yet.</p>)}
      </section>

      <section className="panel">
        <h3>Questions reported by students</h3>
        {reports.length ? reports.map((r) => (
          <p key={r._id}>
            <b>{r.question?.topic}</b>: {r.question?.text || "(deleted question)"}<br />
            <span className="muted">{r.user?.name}: {r.reason}</span>{" "}
            {r.question && <button className="ghost" onClick={() => api(`/quiz/questions/${r.question._id}`, { method: "DELETE" }).then(() => api(`/quiz/reports/${r._id}`, { method: "DELETE" })).then(loadReports)}>Delete question</button>}{" "}
            <button className="ghost" onClick={() => api(`/quiz/reports/${r._id}`, { method: "DELETE" }).then(loadReports)}>Dismiss</button>
          </p>
        )) : <p className="muted">No reports. Students can report a wrong question from the quiz results page.</p>}
      </section>

      <form className="panel stack" onSubmit={addQ}>
        <h3>Add a quiz question</h3>
        {field(q, setQ, "topic", "Subject (for example DSA)")}
        <textarea placeholder="Question" value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} required />
        {q.o.map((v, i) => <input key={i} placeholder={`Option ${i + 1}`} value={v} onChange={(e) => { const o = [...q.o]; o[i] = e.target.value; setQ({ ...q, o }); }} />)}
        <label>Correct option<select value={q.answer} onChange={(e) => setQ({ ...q, answer: e.target.value })}>{[0, 1, 2, 3].map((i) => <option key={i} value={i}>Option {i + 1}</option>)}</select></label>
        <label>Difficulty<select value={q.difficulty} onChange={(e) => setQ({ ...q, difficulty: e.target.value })}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
        {field(q, setQ, "explanation", "Explanation (shown after the quiz)")}
        <button>Add question</button>
      </form>
    </>
  );
}
