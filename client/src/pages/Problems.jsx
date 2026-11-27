import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { runTests } from "../runner.js";

const show = (v) => (v === undefined ? "undefined" : JSON.stringify(v));

export function ProblemList() {
  const [list, setList] = useState([]);
  const [level, setLevel] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { api("/problems").then(setList).catch((e) => setError(e.message)); }, []);
  const shown = list.filter((p) => !level || p.difficulty === level);
  const done = list.filter((p) => p.solved).length;

  return (
    <>
      <h1>Coding practice</h1>
      <p className="lead">{done} of {list.length} solved. Write JavaScript in the editor and run it against test cases.</p>
      {error && <p className="error">{error}</p>}
      <p>Show: <select value={level} onChange={(e) => setLevel(e.target.value)} style={{ width: "auto" }}>
        <option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></select></p>
      <table>
        <thead><tr><th></th><th>Problem</th><th>Topic</th><th>Level</th></tr></thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.slug}>
              <td>{p.solved ? "✓" : ""}</td>
              <td><Link to={`/problems/${p.slug}`}>{p.title}</Link></td>
              <td>{p.topic}</td>
              <td><span className={"tag " + (p.difficulty === "Easy" ? "yes" : p.difficulty === "Hard" ? "no" : "")}>{p.difficulty}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && !error && <p className="muted">No problems yet. Run <code>npm run seed</code> in the server folder.</p>}
    </>
  );
}

export function ProblemPage() {
  const { slug } = useParams();
  const [p, setP] = useState(null);
  const [code, setCode] = useState("");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api(`/problems/${slug}`).then((d) => {
      setP(d);
      let saved = null;
      try { saved = localStorage.getItem("code:" + slug); } catch {}
      setCode(saved || d.starter);
    }).catch((e) => setMsg(e.message));
  }, [slug]);

  const edit = (v) => { setCode(v); try { localStorage.setItem("code:" + slug, v); } catch {} };
  const onKey = (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const t = e.target, s = t.selectionStart;
    edit(code.slice(0, s) + "  " + code.slice(t.selectionEnd));
    requestAnimationFrame(() => (t.selectionStart = t.selectionEnd = s + 2));
  };

  async function run() {
    setBusy(true); setRes(null); setMsg("");
    const r = await runTests(code, p.fn, p.tests);
    if (r.error) setRes({ error: r.error });
    else {
      const rows = r.out.map((o, i) => ({ ...o, expected: p.tests[i].expected, input: p.tests[i].input, ok: !o.err && show(o.got) === show(p.tests[i].expected) }));
      const all = rows.every((x) => x.ok);
      setRes({ rows, all });
      if (all) api(`/problems/${slug}/solved`, { method: "POST" }).catch(() => {});
    }
    setBusy(false);
  }

  async function getHint() {
    setHint("Thinking…");
    try { setHint((await api("/ai/hint", { method: "POST", body: { slug, code } })).hint); }
    catch (e) { setHint(e.message); }
  }

  if (!p) return <p className="muted">{msg || "Loading…"}</p>;
  return (
    <>
      <p><Link to="/problems">← All problems</Link></p>
      <div className="split">
        <section>
          <h1>{p.title} <span className="tag">{p.difficulty}</span></h1>
          <p>{p.statement}</p>
          <p className="muted">Write a function named <code>{p.fn}</code>. Return the answer; do not print it.</p>
          {p.tests.slice(0, 2).map((t, i) => (
            <div className="panel" key={i}>
              <b>Example {i + 1}</b>
              <pre>Input: {t.input.map(show).join(", ")}{"\n"}Output: {show(t.expected)}</pre>
            </div>
          ))}
          <p className="muted">Your code also runs against {p.tests.length - 2} more hidden test cases.</p>
        </section>
        <section>
          <textarea className="code" spellCheck={false} value={code} onChange={(e) => edit(e.target.value)} onKeyDown={onKey} />
          <p>
            <button disabled={busy} onClick={run}>{busy ? "Running…" : "Run all tests"}</button>{" "}
            <button className="ghost" onClick={getHint}>AI hint</button>{" "}
            <button className="ghost" onClick={() => edit(p.starter)}>Reset code</button>
          </p>
          {hint && <p className="panel news">{hint}</p>}
          {res?.error && <p className="error">{res.error}</p>}
          {res?.rows && (
            <>
              <p className={res.all ? "good" : "error"}><b>{res.all ? "All tests passed. Marked as solved." : `${res.rows.filter((r) => r.ok).length} of ${res.rows.length} tests passed.`}</b></p>
              {res.rows.map((r, i) => (
                <div key={i} className={"panel q " + (r.ok ? "ok" : "bad")}>
                  <b>Test {i + 1}: {r.ok ? "passed" : "failed"}</b>
                  {i < 2 || !r.ok ? <pre>Input: {r.input.map(show).join(", ")}{"\n"}Expected: {show(r.expected)}{"\n"}Got: {r.err ? r.err : show(r.got)}</pre> : null}
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </>
  );
}
