import { useEffect, useState } from "react";
import { request } from "./api";
import Dashboard from "./Dashboard";

const COLUMNS = ["To Do", "In Progress", "In Review", "Done"];

const empty = { title: "", description: "", status: "To Do",
  priority: "Medium", due_date: "", assignee_id: "" };

export default function Tasks({ project }) {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(null); // null means the form is closed
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [message, setMessage] = useState("");

  const path = `/projects/${project.id}/tasks`;

  function load() {
    request(path).then(setTasks).catch(() => setMessage("Could not load tasks"));
  }

  useEffect(() => {
    load();
    request("/users").then(setUsers).catch(() => setMessage("Could not load users"));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function send(url, method, body) {
    setMessage("");
    try {
      await request(url, method, body);
      load();
      return true;
    } catch {
      setMessage("Something went wrong");
      return false;
    }
  }

  async function save(e) {
    e.preventDefault();
    const body = { ...form, due_date: form.due_date || null,
      assignee_id: form.assignee_id ? Number(form.assignee_id) : null };
    const ok = await send(form.id ? `/tasks/${form.id}` : path,
                          form.id ? "PUT" : "POST", body);
    if (ok) setForm(null);
  }

  function edit(t) {
    setForm({ ...t, due_date: t.due_date || "", assignee_id: t.assignee_id || "" });
  }

  const shown = tasks.filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase()) &&
    (priority === "All" || t.priority === priority));

  return (
    <>
      <Dashboard key={JSON.stringify(tasks)} />

      <div className="toolbar">
        <input placeholder="Search tasks..." value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="All">All priorities</option>
          <option>Low</option><option>Medium</option><option>High</option>
        </select>
        <button className="primary" onClick={() => setForm(empty)}>+ New task</button>
      </div>

      {message && <p className="error">{message}</p>}

      <div className="board">
        {COLUMNS.map((column) => {
          const items = shown.filter((t) => t.status === column);
          return (
            <section key={column}>
              <div className="column-head">
                <b>{column}</b> <span className="count">{items.length}</span>
                <button onClick={() => setForm({ ...empty, status: column })}>+</button>
              </div>

              {items.map((t) => {
                const user = users.find((u) => u.id === t.assignee_id);
                return (
                  <div className="task" key={t.id}>
                    <span className={`tag ${t.priority}`}>{t.priority}</span>
                    <h3>{t.title}</h3>
                    <p className="muted">{t.description}</p>
                    <div className="meta">
                      <span className="avatar" title={user?.name || "Unassigned"}>
                        {user ? user.name.charAt(0).toUpperCase() : "?"}
                      </span>
                      <span>{t.due_date ? `Due ${t.due_date}` : "No due date"}</span>
                    </div>
                    <div className="actions">
                      <select value={t.status}
                        onChange={(e) => send(`/tasks/${t.id}`, "PUT",
                                              { ...t, status: e.target.value })}>
                        {COLUMNS.map((c) => <option key={c}>{c}</option>)}
                      </select>
                      <button onClick={() => edit(t)}>Edit</button>
                      <button onClick={() => {
                        if (window.confirm("Delete this task?"))
                          send(`/tasks/${t.id}`, "DELETE");
                      }}>Delete</button>
                    </div>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>

      {form && (
        <div className="overlay">
          <form className="modal" onSubmit={save}>
            <h2>{form.id ? "Edit task" : "New task"}</h2>
            <input name="title" placeholder="Task title" value={form.title}
              onChange={change} required />
            <input name="description" placeholder="Description"
              value={form.description} onChange={change} />
            <select name="status" value={form.status} onChange={change}>
              {COLUMNS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select name="priority" value={form.priority} onChange={change}>
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
            <input type="date" name="due_date" value={form.due_date} onChange={change} />
            <select name="assignee_id" value={form.assignee_id} onChange={change}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <button className="primary">Save</button>
            <button type="button" onClick={() => setForm(null)}>Cancel</button>
          </form>
        </div>
      )}
    </>
  );
}
