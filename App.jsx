import { useState } from "react";
import Projects from "./Projects";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    try {
      const res = isRegister
        ? await fetch(`${API}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password }),
          })
        : await fetch(`${API}/login`, {
            method: "POST",
            body: new URLSearchParams({ username: email, password }),
          });
      const data = await res.json();
      if (!res.ok) {
        setMessage(typeof data.detail === "string" ? data.detail : "Check your details");
      } else if (isRegister) {
        setIsRegister(false);
        setMessage("Registered. Now log in.");
      } else {
        localStorage.setItem("token", data.access_token);
        setToken(data.access_token);
      }
    } catch {
      setMessage("Cannot reach the backend. Is it running?");
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
  }

  if (token) {
    return <Projects onLogout={logout} />;
  }

  return (
    <form className="box" onSubmit={handleSubmit}>
      <h1>{isRegister ? "Register" : "Login"}</h1>
      {isRegister && (
        <input placeholder="Name" value={name} required
          onChange={(e) => setName(e.target.value)} />
      )}
      <input type="email" placeholder="Email" value={email} required
        onChange={(e) => setEmail(e.target.value)} />
      <input type="password" placeholder="Password" value={password} required
        onChange={(e) => setPassword(e.target.value)} />
      <button>{isRegister ? "Register" : "Login"}</button>
      <button type="button" onClick={() => setIsRegister(!isRegister)}>
        {isRegister ? "I have an account" : "Create an account"}
      </button>
      <p>{message}</p>
    </form>
  );
}
