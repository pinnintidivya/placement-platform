import { useState } from "react";
import { Routes, Route, NavLink, Navigate, useNavigate } from "react-router-dom";
import Auth from "./pages/Auth.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Quiz from "./pages/Quiz.jsx";
import Tracker from "./pages/Tracker.jsx";
import Companies from "./pages/Companies.jsx";
import Profile from "./pages/Profile.jsx";
import Admin from "./pages/Admin.jsx";
import Coach from "./pages/Coach.jsx";
import Experiences from "./pages/Experiences.jsx";
import { ProblemList, ProblemPage } from "./pages/Problems.jsx";

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const nav = useNavigate();

  const save = (u) => { localStorage.setItem("user", JSON.stringify(u)); setUser(u); };
  const onAuth = (d) => { localStorage.setItem("token", d.token); save(d.user); nav(d.user.role === "admin" ? "/admin" : "/"); };
  const logout = () => { localStorage.clear(); setUser(null); nav("/"); };

  // Not logged in: /admin-login shows the coordinator door, everything else shows student login
  if (!user)
    return (
      <Routes>
        <Route path="/admin-login" element={<AdminLogin onAuth={onAuth} />} />
        <Route path="*" element={<Auth onAuth={onAuth} />} />
      </Routes>
    );

  const admin = user.role === "admin";
  return (
    <>
      <header className="nav">
        <span className="brand">PlacementPrep</span>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/quiz">Quizzes</NavLink>
          <NavLink to="/problems">Coding</NavLink>
          <NavLink to="/coach">AI Coach</NavLink>
          <NavLink to="/companies">Companies</NavLink>
          <NavLink to="/experiences">Experiences</NavLink>
          <NavLink to="/tracker">My applications</NavLink>
          <NavLink to="/profile">Profile</NavLink>
          {admin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <span className="who">{user.name}{admin ? " (coordinator)" : ""}</span>
        <button className="ghost" onClick={logout}>Log out</button>
      </header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/problems" element={<ProblemList />} />
          <Route path="/problems/:slug" element={<ProblemPage />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/experiences" element={<Experiences user={user} />} />
          <Route path="/companies" element={<Companies user={user} />} />
          <Route path="/tracker" element={<Tracker />} />
          <Route path="/profile" element={<Profile user={user} onSave={save} />} />
          <Route path="/admin" element={<Admin user={user} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
