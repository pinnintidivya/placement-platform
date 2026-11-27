import { useEffect, useState } from "react";
import { api } from "../api.js";

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Quiz() {
  const [topics, setTopics] = useState([]);
  const [level, setLevel] = useState("");
  const [topic, setTopic] = useState(null);
  const [qs, setQs] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [left, setLeft] = useState(null); // seconds remaining, only used in mock tests
  const [error, setError] = useState("");

  useEffect(() => { api("/quiz/topics").then(setTopics).catch((e) => setError(e.message)); }, []);

  // Countdown for mock tests; submits automatically at zero
  useEffect(() => {
    if (left === null || result) return;
    if (left <= 0) { submit(); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, result]);

  async function start(name, mock = false) {
    setError(""); setResult(null); setAnswers({});
    try {
      const url = mock ? "/quiz/mock" : `/quiz/questions/${encodeURIComponent(name)}${level ? `?difficulty=${level}` : ""}`;
      const data = await api(url);
      if (!data.length) return setError("No questions found for this choice.");
      setQs(data); setTopic(name); setLeft(mock ? 30 * 60 : null);
    } catch (e) { setError(e.message); }
  }

  async function submit() {
    setLeft(null);
    const body = {};
    qs.forEach((q) => (body[q._id] = answers[q._id] ?? -1)); // skipped = -1, counts as wrong
    try { setResult(await api("/quiz/submit", { method: "POST", body: { topic, answers: body } })); window.scrollTo(0, 0); }
    catch (e) { setError(e.message); }
  }

  async function report(id) {
    const reason = window.prompt("What is wrong with this question?");
    if (reason) { await api("/quiz/report", { method: "POST", body: { questionId: id, reason } }); alert("Thanks, the coordinator will check it."); }
  }

  const reset = () => { setTopic(null); setResult(null); setQs([]); setLeft(null); };
  const mock = topic === "Mock Test";

  if (error) return <><p className="error">{error}</p><button onClick={() => { setError(""); reset(); }}>Back</button></>;

  if (result)
    return (
      <>
        <div className="score"><b>{result.score}</b><span>out of {result.total} correct ({Math.round((100 * result.score) / result.total)}%)</span></div>
        {result.review.map((r, i) => (
          <section key={r._id} className={"panel q " + (r.correct ? "ok" : "bad")}>
            <p><b>{i + 1}.</b> {r.text} {mock && <span className="tag">{r.topic}</span>}</p>
            {r.options.map((o, j) => <div key={j} className={"opt " + (j === r.answer ? "right" : j === r.chosen ? "wrong" : "")}>{o}</div>)}
            <p className="muted">{r.chosen === -1 ? "Skipped. " : ""}{r.explanation} <a href="#" onClick={(e) => { e.preventDefault(); report(r._id); }}>Report this question</a></p>
          </section>
        ))}
        <button onClick={() => start(topic, mock)}>Try {topic} again</button>{" "}
        <button className="ghost" onClick={reset}>Choose another topic</button>
      </>
    );

  if (topic)
    return (
      <>
        {left !== null && <div className={"timer " + (left < 300 ? "low" : "")}>Time left {fmt(left)}</div>}
        <h1>{topic}{!mock && level ? ` (${level})` : ""}</h1>
        <p className="lead">{qs.length} questions. Pick one answer for each, then submit.</p>
        {qs.map((q, i) => (
          <section key={q._id} className="panel q">
            <p><b>{i + 1}.</b> {q.text} <span className="tag">{q.difficulty}</span></p>
            {q.options.map((o, j) => (
              <label key={j} className={"opt pick " + (answers[q._id] === j ? "chosen" : "")}>
                <input type="radio" name={q._id} checked={answers[q._id] === j} onChange={() => setAnswers({ ...answers, [q._id]: j })} /> {o}
              </label>
            ))}
          </section>
        ))}
        <button onClick={submit}>Submit answers ({Object.keys(answers).length}/{qs.length} answered)</button>{" "}
        <button className="ghost" onClick={reset}>Quit</button>
      </>
    );

  return (
    <>
      <h1>Practice</h1>
      <p className="lead">Pick a subject for 10 random questions, or take a full mock test.</p>
      <section className="panel row">
        <div><b>Mock test</b><div className="muted">30 questions from all subjects, 30 minutes, auto-submits.</div></div>
        <button onClick={() => start("Mock Test", true)}>Start mock test</button>
      </section>
      <p>Difficulty for subject quizzes:{" "}
        <select value={level} onChange={(e) => setLevel(e.target.value)} style={{ width: "auto" }}>
          <option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option>
        </select>
      </p>
      <div className="grid">
        {topics.map((t) => (
          <button key={t._id} className="topic" onClick={() => start(t._id)}>
            <b>{t._id}</b><span>{t.count} questions in the bank</span>
          </button>
        ))}
      </div>
      {!topics.length && <p className="muted">No questions yet. Run <code>npm run seed</code> in the server folder.</p>}
    </>
  );
}
