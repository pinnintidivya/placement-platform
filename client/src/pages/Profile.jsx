import { useState } from "react";
import { api } from "../api.js";
import { BRANCHES } from "../utils.js";

// CGPA, branch and backlogs decide which companies a student is eligible for
export default function Profile({ user, onSave }) {
  const [f, setF] = useState({ cgpa: user.cgpa ?? "", branch: user.branch || "", backlogs: user.backlogs ?? 0 });
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try { onSave({ ...user, ...(await api("/auth/profile", { method: "PUT", body: f })) }); setMsg("Saved. Your eligibility on the Companies page is updated."); }
    catch (err) { setMsg(err.message); }
  }

  return (
    <>
      <h1>Your profile</h1>
      <p className="lead">Companies set minimum CGPA, branch and backlog rules. Fill these in so the site can show where you are eligible.</p>
      <form className="panel stack" style={{ maxWidth: 420 }} onSubmit={submit}>
        <label>CGPA (0 to 10)<input type="number" step="0.01" min="0" max="10" value={f.cgpa} onChange={set("cgpa")} required /></label>
        <label>Branch
          <select value={f.branch} onChange={set("branch")} required>
            <option value="">Choose your branch</option>
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label>Current backlogs<input type="number" min="0" value={f.backlogs} onChange={set("backlogs")} /></label>
        <button>Save profile</button>
        {msg && <p className="muted">{msg}</p>}
      </form>
    </>
  );
}
