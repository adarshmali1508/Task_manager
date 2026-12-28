import { useEffect, useState } from "react";
import { request } from "./api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    request("/dashboard").then(setStats).catch(() => setStats(null));
  }, []);

  if (!stats) return null;

  return (
    <div className="stats">
      <div className="card">All tasks<h2>{stats.total}</h2></div>
      <div className="card">Completed<h2>{stats.completed}</h2></div>
      <div className="card">Pending<h2>{stats.pending}</h2></div>
      <div className="card">Overdue<h2>{stats.overdue}</h2></div>
    </div>
  );
}
