import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { api } from "../api.js";

const COLORS = ["#2f5bea", "#e8a317", "#13a07a", "#8a5cf6", "#1b9ac4", "#d1455b"];

export default function Dashboard({ user }) {
  const [s, setS] = useState(null);
  const [board, setBoard] = useState([]);
  const [news, setNews] = useState([]);
  const [daily, setDaily] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/stats").then(setS).catch((e) => setError(e.message));
    api("/stats/leaderboard").then(setBoard).catch(() => {});
    api("/announcements").then(setNews).catch(() => {});
    api("/problems/daily/today").then(setDaily).catch(() => {});
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!s) return <p className="muted">Loading your dashboard…</p>;

  const weakest = [...s.topics].sort((a, b) => a.percent - b.percent)[0];
  const avg = s.topics.length ? Math.round(s.topics.reduce((t, x) => t + x.percent, 0) / s.topics.length) : 0;

  return (
    <>
      <h1>Hello, {user.name.split(" ")[0]}</h1>
      <p className="lead">
        {weakest ? <>Your weakest topic is <b>{weakest.topic}</b> at {weakest.percent}%. <Link to="/quiz">Practise it now</Link>.</>
          : <>You haven't taken a quiz yet. <Link to="/quiz">Start your first one</Link>.</>}
      </p>

      {daily && <p className="lead">Today's challenge: <Link to={`/problems/${daily.slug}`}>{daily.title}</Link> ({daily.difficulty})</p>}

      {news.length > 0 && (
        <section className="panel news">
          <h3>Announcements</h3>
          {news.map((n) => <p key={n._id}><b>{n.title}</b>{n.body ? ` — ${n.body}` : ""} <span className="muted">({new Date(n.createdAt).toLocaleDateString()})</span></p>)}
        </section>
      )}

      <div className="stats">
        <div><b>{s.readiness}%</b><span>placement readiness</span></div>
        <div><b>{s.streak}</b><span>day streak</span></div>
        <div><b>{s.solved}/{s.totalProblems}</b><span>problems solved</span></div>
        <div><b>{s.totalQuizzes}</b><span>quizzes taken</span></div>
        <div><b>{avg}%</b><span>average score</span></div>
        <div><b>{s.totalApplications}</b><span>applications tracked</span></div>
      </div>

      <div className="grid">
        <section className="panel">
          <h3>Score by topic</h3>
          {s.topics.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={s.topics}>
                <XAxis dataKey="topic" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" />
                <Tooltip />
                <Bar dataKey="percent" fill="#2f5bea" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="muted">Take a quiz to see your topics here.</p>}
        </section>

        <section className="panel">
          <h3>Last 10 quizzes</h3>
          {s.history.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={s.history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" />
                <Tooltip />
                <Line type="monotone" dataKey="percent" stroke="#13a07a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="muted">Your progress line will appear after a few quizzes.</p>}
        </section>

        <section className="panel">
          <h3>Applications by stage</h3>
          {s.status.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={s.status} dataKey="value" nameKey="name" outerRadius={85} label>
                  {s.status.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="muted">Add a company in <Link to="/tracker">My applications</Link>.</p>}
        </section>

        <section className="panel">
          <h3>Leaderboard</h3>
          {board.length ? (
            <table>
              <thead><tr><th>#</th><th>Student</th><th>Correct</th><th>Accuracy</th></tr></thead>
              <tbody>
                {board.map((r, i) => (
                  <tr key={i}><td>{i + 1}</td><td>{r.name}</td><td>{r.score}</td><td>{r.percent}%</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No scores yet. Be the first on the board.</p>}
        </section>
      </div>
    </>
  );
}
