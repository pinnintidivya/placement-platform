import { useEffect, useState } from "react";
import { api } from "../api.js";

export const STAGES = ["Wishlist", "Applied", "Test", "Interview", "Offer", "Rejected"];
const empty = { company: "", role: "", status: "Applied", deadline: "", notes: "" };

export default function Tracker() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const load = () => api("/applications").then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    try { await api("/applications", { method: "POST", body: form }); setForm(empty); setError(""); load(); }
    catch (err) { setError(err.message); }
  }
  const changeStatus = async (a, status) => { await api(`/applications/${a._id}`, { method: "PUT", body: { ...a, status } }); load(); };
  const remove = async (a) => { await api(`/applications/${a._id}`, { method: "DELETE" }); load(); };

  return (
    <>
      <h1>My applications</h1>
      <form className="panel row" onSubmit={add}>
        <input placeholder="Company" value={form.company} onChange={set("company")} required />
        <input placeholder="Role" value={form.role} onChange={set("role")} />
        <select value={form.status} onChange={set("status")}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        <input type="date" value={form.deadline} onChange={set("deadline")} title="Deadline" />
        <input placeholder="Notes" value={form.notes} onChange={set("notes")} />
        <button>Add application</button>
      </form>
      {error && <p className="error">{error}</p>}
      {list.length ? (
        <table>
          <thead><tr><th>Company</th><th>Role</th><th>Stage</th><th>Deadline</th><th>Notes</th><th></th></tr></thead>
          <tbody>
            {list.map((a) => (
              <tr key={a._id}>
                <td><b>{a.company}</b></td><td>{a.role}</td>
                <td><select value={a.status} onChange={(e) => changeStatus(a, e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></td>
                <td>{a.deadline ? new Date(a.deadline).toLocaleDateString() : "-"}</td>
                <td>{a.notes}</td>
                <td><button className="ghost" onClick={() => remove(a)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted">Nothing here yet. Add the first company you plan to apply to.</p>}
    </>
  );
}
