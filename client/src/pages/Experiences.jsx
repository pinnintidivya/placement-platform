import { useEffect, useState } from "react";
import { api } from "../api.js";

const empty = { company: "", role: "", result: "Waiting", rounds: "", tips: "", anonymous: false };

export default function Experiences({ user }) {
  const [list, setList] = useState([]);
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const load = () => api("/experiences").then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    try { await api("/experiences", { method: "POST", body: f }); setF(empty); setError(""); load(); }
    catch (err) { setError(err.message); }
  }

  return (
    <>
      <h1>Interview experiences</h1>
      <p className="lead">Attended a drive? Share what was asked so your juniors and friends know what to expect.</p>
      <form className="panel stack" onSubmit={submit}>
        <div className="row">
          <input placeholder="Company" value={f.company} onChange={set("company")} required />
          <input placeholder="Role" value={f.role} onChange={set("role")} />
          <select value={f.result} onChange={set("result")}><option>Waiting</option><option>Selected</option><option>Not selected</option></select>
        </div>
        <textarea placeholder="Rounds and the questions that were asked" value={f.rounds} onChange={set("rounds")} required />
        <textarea placeholder="Tips for others (optional)" value={f.tips} onChange={set("tips")} />
        <label><input type="checkbox" checked={f.anonymous} onChange={set("anonymous")} style={{ width: "auto" }} /> Post anonymously</label>
        <button>Share experience</button>
        {error && <p className="error">{error}</p>}
      </form>
      {list.map((x) => (
        <section className="panel" key={x._id}>
          <h3>{x.company} {x.role && `· ${x.role}`} <span className={"tag " + (x.result === "Selected" ? "yes" : x.result === "Not selected" ? "no" : "")}>{x.result}</span></h3>
          <p style={{ whiteSpace: "pre-wrap" }}>{x.rounds}</p>
          {x.tips && <p className="muted" style={{ whiteSpace: "pre-wrap" }}>Tips: {x.tips}</p>}
          <p className="muted">By {x.author}, {new Date(x.createdAt).toLocaleDateString()} {(user.role === "admin" || x.user === user.id) && <a href="#" onClick={(e) => { e.preventDefault(); api(`/experiences/${x._id}`, { method: "DELETE" }).then(load); }}>Delete</a>}</p>
        </section>
      ))}
      {!list.length && <p className="muted">No experiences yet. Be the first to share one.</p>}
    </>
  );
}
