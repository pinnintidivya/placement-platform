import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

const d = (v) => new Date(v).toLocaleDateString();

export default function Companies({ user }) {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState("");
  const load = () => api("/companies").then(setList).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);

  async function apply(c) {
    try { await api(`/companies/${c._id}/apply`, { method: "POST" }); setMsg(`Applied to ${c.name}. Track it in My applications.`); load(); }
    catch (e) { setMsg(e.message); }
  }
  async function remove(c) { await api(`/companies/${c._id}`, { method: "DELETE" }); load(); }

  const incomplete = user.role !== "admin" && (user.cgpa == null || !user.branch);

  return (
    <>
      <h1>Companies visiting campus</h1>
      {incomplete && <p className="lead">Add your CGPA and branch in <Link to="/profile">Profile</Link> to see where you are eligible.</p>}
      {msg && <p className="lead">{msg}</p>}
      <div className="grid">
        {list.map((c) => (
          <section className="panel" key={c._id}>
            <h3>{c.name} <span className={"tag " + (c.eligible ? "yes" : "no")}>{c.eligible ? "Eligible" : "Not eligible"}</span></h3>
            <p>{c.role}{c.package ? ` · ${c.package}` : ""}</p>
            <p className="muted">
              Min CGPA {c.minCgpa || 0} · {c.branches.length ? c.branches.join(", ") : "All branches"} · {c.maxBacklogs >= 99 ? "Backlogs allowed" : `Max ${c.maxBacklogs} backlogs`}
            </p>
            {c.rounds.length > 0 && <p className="muted">Rounds: {c.rounds.join(" → ")}</p>}
            {c.description && <p className="muted">{c.description}</p>}
            <p className="muted">{c.deadline ? "Apply by " + d(c.deadline) : "No deadline set"}{c.driveDate ? ` · Drive on ${d(c.driveDate)}` : ""}</p>
            {!c.eligible && <p className="error">{c.reasons.join(". ")}</p>}
            <button disabled={!c.eligible || c.applied} onClick={() => apply(c)}>{c.applied ? "Applied" : "Apply"}</button>{" "}
            {user.role === "admin" && <button className="ghost" onClick={() => remove(c)}>Remove</button>}
          </section>
        ))}
      </div>
      {!list.length && <p className="muted">No companies posted yet. The placement coordinator adds them from the Admin page.</p>}
    </>
  );
}
