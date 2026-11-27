import { useState } from "react";
import { api } from "../api.js";

// Separate login page for the placement coordinator: open /admin-login
export default function AdminLogin({ onAuth }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    try { onAuth(await api("/auth/admin-login", { method: "POST", body: form })); }
    catch (err) { setError(err.message); }
  }

  return (
    <div className="auth">
      <section className="auth-side">
        <h1>Placement coordinator login</h1>
        <p>Post companies, upload drives in bulk, see who applied, and send announcements to every student.</p>
      </section>
      <form className="auth-form" onSubmit={submit}>
        <h2>Coordinator access</h2>
        <label>Email<input type="email" value={form.email} onChange={set("email")} required /></label>
        <label>Password<input type="password" value={form.password} onChange={set("password")} required /></label>
        {error && <p className="error">{error}</p>}
        <button>Log in as coordinator</button>
        <p className="swap">Student? <a href="/">Go to student login</a></p>
      </form>
    </div>
  );
}
