import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      // Backend ko username/password bhejo
      const res = await api.post("/auth/login", { username, password });

      // Mila hua token aur role browser mein save karo
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);

      // Admin -> dashboard, scanner (volunteer) -> seedha scan page
      navigate(res.data.role === "scanner" ? "/admin/scan" : "/admin");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="page-center">
      <div className="card">
        <div className="card-header">
          <div className="icon-circle">🔐</div>
          <h1>Admin Login</h1>
          <p className="muted">Dashboard dekhne ke liye login karein</p>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            Username
            <input
              className="input"
              type="text"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>

          <label className="field">
            Password
            <input
              className="input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button className="btn btn-primary btn-block" type="submit">
            Login
          </button>
        </form>

        {error && <div className="alert alert-error">{error}</div>}
      </div>
    </div>
  );
}

export default AdminLogin;