import { useState } from "react";
import { api } from "../api.js";

const post = (path, body) => api(path, { method: "POST", body });

export default function Coach() {
  const [tab, setTab] = useState("interview");
  return (
    <>
      <h1>AI Coach</h1>
      <div className="tabs">
        {[["interview", "Mock interview"], ["resume", "Resume checker"], ["plan", "Study plan"]].map(([k, l]) => (
          <button key={k} className={tab === k ? "" : "ghost"} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === "interview" && <Interview />}
      {tab === "resume" && <Resume />}
      {tab === "plan" && <Plan />}
    </>
  );
}

function Interview() {
  const [kind, setKind] = useState("Technical");
  const [role, setRole] = useState("Software Developer");
  const [log, setLog] = useState([]); // {role, text, score?, feedback?}
  const [answer, setAnswer] = useState("");
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const history = (l) => l.map((x) => ({ role: x.role, text: x.text }));

  async function call(next) {
    setBusy(true); setError("");
    try {
      const r = await post("/ai/interview", { kind, role, history: history(next) });
      // attach the score and feedback to the candidate's last answer, then add the next question
      const prev = next.length ? [...next.slice(0, -1), { ...next[next.length - 1], score: r.score, feedback: r.feedback }] : next;
      setLog([...prev, { role: "interviewer", text: r.question }]);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }
  const start = () => { setSummary(null); call([]); };
  const send = () => { if (!answer.trim()) return; const next = [...log, { role: "candidate", text: answer }]; setAnswer(""); call(next); };
  async function finish() {
    setBusy(true);
    try { setSummary(await post("/ai/interview/summary", { history: history(log) })); } catch (e) { setError(e.message); }
    setBusy(false);
  }

  if (!log.length)
    return (
      <section className="panel stack" style={{ maxWidth: 480 }}>
        <label>Interview type<select value={kind} onChange={(e) => setKind(e.target.value)}><option>Technical</option><option>HR</option><option>Behavioural</option></select></label>
        <label>Role you are preparing for<input value={role} onChange={(e) => setRole(e.target.value)} /></label>
        <button disabled={busy} onClick={start}>{busy ? "Starting…" : "Start interview"}</button>
        {error && <p className="error">{error}</p>}
      </section>
    );

  return (
    <>
      {log.map((m, i) => (
        <div key={i} className={"bubble " + m.role}>
          <b>{m.role === "interviewer" ? "Interviewer" : "You"}</b>
          <p>{m.text}</p>
          {m.feedback && <p className="muted">Score {m.score}/10. {m.feedback}</p>}
        </div>
      ))}
      {error && <p className="error">{error}</p>}
      {summary ? (
        <section className="panel">
          <h3>Interview summary: {summary.overall}/10</h3>
          <p><b>Strengths</b></p><ul>{summary.strengths?.map((s, i) => <li key={i}>{s}</li>)}</ul>
          <p><b>To improve</b></p><ul>{summary.improvements?.map((s, i) => <li key={i}>{s}</li>)}</ul>
          <p>{summary.advice}</p>
          <button onClick={() => { setLog([]); setSummary(null); }}>New interview</button>
        </section>
      ) : (
        <>
          <textarea placeholder="Type your answer like you would say it in the interview" value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={busy} />
          <p><button disabled={busy || !answer.trim()} onClick={send}>{busy ? "Thinking…" : "Send answer"}</button>{" "}
            <button className="ghost" disabled={busy || log.length < 3} onClick={finish}>End and get summary</button></p>
        </>
      )}
    </>
  );
}

function Resume() {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    setBusy(true); setError(""); setR(null);
    try { setR(await post("/ai/resume", { resume, jd })); } catch (e) { setError(e.message); }
    setBusy(false);
  }
  return (
    <>
      <p className="lead">Paste your resume text and the job description. You get a match score and exact changes to make.</p>
      <div className="grid">
        <textarea className="tall" placeholder="Paste your resume text here" value={resume} onChange={(e) => setResume(e.target.value)} />
        <textarea className="tall" placeholder="Paste the job description here" value={jd} onChange={(e) => setJd(e.target.value)} />
      </div>
      <p><button disabled={busy || resume.length < 50 || jd.length < 30} onClick={check}>{busy ? "Analysing…" : "Check my resume"}</button></p>
      {error && <p className="error">{error}</p>}
      {r && (
        <section className="panel">
          <div className="score"><b>{r.score}</b><span>/ 100 match</span></div>
          <p><b>Matched:</b> {r.matched?.join(", ") || "none"}</p>
          <p><b>Missing:</b> {r.missing?.join(", ") || "none"}</p>
          <p><b>What to change</b></p><ul>{r.suggestions?.map((s, i) => <li key={i}>{s}</li>)}</ul>
          <p><b>Suggested summary:</b> {r.summary}</p>
        </section>
      )}
    </>
  );
}

function Plan() {
  const [weeks, setWeeks] = useState(4);
  const [target, setTarget] = useState("");
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function make() {
    setBusy(true); setError(""); setR(null);
    try { setR(await post("/ai/plan", { weeks, target })); } catch (e) { setError(e.message); }
    setBusy(false);
  }
  return (
    <>
      <p className="lead">Your plan is built from your real quiz scores and coding progress, so take a few quizzes first.</p>
      <section className="panel row">
        <input placeholder="Target (for example TCS, Infosys, product companies)" value={target} onChange={(e) => setTarget(e.target.value)} />
        <select value={weeks} onChange={(e) => setWeeks(e.target.value)}>{[1, 2, 3, 4, 6, 8].map((w) => <option key={w} value={w}>{w} weeks</option>)}</select>
        <button disabled={busy} onClick={make}>{busy ? "Planning…" : "Make my plan"}</button>
      </section>
      {error && <p className="error">{error}</p>}
      {r && (
        <>
          <p className="lead">{r.note}</p>
          {r.plan?.map((w) => (
            <section className="panel" key={w.week}>
              <h3>Week {w.week}: {w.focus}</h3>
              <ul>{w.tasks?.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}
