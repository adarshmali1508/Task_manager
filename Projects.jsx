import { useEffect, useState } from "react";
import { request } from "./api";
import Tasks from "./Tasks";
import Dashboard from "./Dashboard";

export default function Projects({ onLogout }) {
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null); // null means the form is closed
  const [message, setMessage] = useState("");

  const project = projects.find((p) => p.id === selectedId) || projects[0];

  function load() {
    request("/projects")
      .then(setProjects)
      .catch(() => setMessage("Could not load projects"));
  }

  useEffect(load, []);

  async function save(e) {
    e.preventDefault();
    setMessage("");
    const body = { title: form.title, description: form.description };
    try {
      const saved = await request(
        form.id ? `/projects/${form.id}` : "/projects",
        form.id ? "PUT" : "POST",
        body
      );
      setSelectedId(saved.id);
      setForm(null);
      load();
    } catch {
      setMessage("Could not save the project");
    }
  }

  async function remove() {
    if (!window.confirm("Delete this project and its tasks?")) return;
    try {
      await request(`/projects/${project.id}`, "DELETE");
      setSelectedId(null);
      load();
    } catch {
      setMessage("Could not delete the project");
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">TaskFlow</div>
        <div className="label">MY PROJECTS</div>

        {projects.map((p) => (
          <button key={p.id}
            className={p.id === project?.id ? "nav active" : "nav"}
            onClick={() => setSelectedId(p.id)}>
            <span className="icon">{p.title.charAt(0).toUpperCase()}</span>
            {p.title}
          </button>
        ))}

        <button className="nav"
          onClick={() => setForm({ title: "", description: "" })}>
          + New project
        </button>

        <button className="nav logout" onClick={onLogout}>Log out</button>
      </aside>

      <main className="content">
        {message && <p className="error">{message}</p>}

        {project ? (
          <>
            <header className="header">
              <div>
                <h1>{project.title}</h1>
                <p className="muted">{project.description}</p>
              </div>
              <div>
                <button onClick={() => setForm(project)}>Edit project</button>{" "}
                <button onClick={remove}>Delete project</button>
              </div>
            </header>
            <Tasks key={project.id} project={project} />
          </>
        ) : (
          <>
            <h1>Welcome</h1>
            <p className="muted">Click "+ New project" to begin.</p>
            <Dashboard />
          </>
        )}
      </main>

      {form && (
        <div className="overlay">
          <form className="modal" onSubmit={save}>
            <h2>{form.id ? "Edit project" : "New project"}</h2>
            <input placeholder="Project title" value={form.title} required
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input placeholder="Description" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <button className="primary">Save</button>
            <button type="button" onClick={() => setForm(null)}>Cancel</button>
          </form>
        </div>
      )}
    </div>
  );
}
