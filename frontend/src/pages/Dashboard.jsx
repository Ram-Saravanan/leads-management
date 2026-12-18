import { useEffect, useState } from "react";
import { api } from "../api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/dashboard").then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p>Loading...</p>;

  return (
    <>
      <h2>Dashboard</h2>
      <div className="stats">
        <div className="card stat">Total<div className="num">{stats.total}</div></div>
        {Object.entries(stats.counts).map(([status, n]) => (
          <div className={`card stat ${status}`} key={status}>{status}<div className="num">{n}</div></div>
        ))}
      </div>
    </>
  );
}
