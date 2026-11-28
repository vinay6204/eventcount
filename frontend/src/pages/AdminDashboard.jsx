import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

function AdminDashboard() {
  const [registrations, setRegistrations] = useState([]);
  const [count, setCount] = useState(0);
  const [totalGuests, setTotalGuests] = useState(0);
  const [totalPeople, setTotalPeople] = useState(0);
  const [checkedInCount, setCheckedInCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(""); // table mein naam/email/phone se dhoondhne ke liye
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Har protected request ke saath token bhejna padta hai
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Token galat/expire ho gaya ho to logout karke login page par bhejo
  const handleAuthError = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      navigate("/admin/login");
      return true;
    }
    return false;
  };

  // 1. Page khulte hi registrations load karo
  useEffect(() => {
    // Token hi nahi hai -> seedha login page
    if (!token) {
      navigate("/admin/login");
      return;
    }
    // Scanner (volunteer) dashboard nahi dekh sakta -> scan page
    if (role === "scanner") {
      navigate("/admin/scan");
      return;
    }

    const fetchRegistrations = async () => {
      try {
        const res = await api.get("/registrations", authHeader);
        setRegistrations(res.data.registrations);
        setCount(res.data.count);
        setTotalGuests(res.data.totalGuests);
        setTotalPeople(res.data.totalPeople);
        setCheckedInCount(res.data.checkedInCount);
      } catch (err) {
        if (!handleAuthError(err)) {
          setError(err.response?.data?.message || "Data load nahi hua");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchRegistrations();

    // Har 10 second mein data refresh -> scan hote hi dashboard par green dikhega
    const interval = setInterval(fetchRegistrations, 10000);
    return () => clearInterval(interval); // page band ho to refresh band
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Delete button
  const handleDelete = async (id, guests = 0, checkedIn = false) => {
    if (!window.confirm("Kya aap ye registration delete karna chahte hain?")) return;

    try {
      await api.delete(`/registrations/${id}`, authHeader);
      // List se bhi hata do, dobara fetch karne ki zarurat nahi
      setRegistrations((prev) => prev.filter((r) => r._id !== id));
      setCount((prev) => prev - 1);
      if (checkedIn) setCheckedInCount((prev) => prev - 1);
      // Us registration ke guests bhi total se ghatao
      setTotalGuests((prev) => prev - guests);
      setTotalPeople((prev) => prev - 1 - guests);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err.response?.data?.message || "Delete nahi hua");
      }
    }
  };

  // 3. Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/admin/login");
  };

  if (loading) return <div className="loader">Loading...</div>;

  // Search box ke hisaab se list filter karo
  const query = search.trim().toLowerCase();
  const filtered = registrations.filter(
    (r) =>
      r.name.toLowerCase().includes(query) ||
      r.email.toLowerCase().includes(query) ||
      r.phone.includes(query)
  );

  // Kitne % log aa chuke hain (progress bar ke liye)
  const checkedInPercent = count ? Math.round((checkedInCount / count) * 100) : 0;

  return (
    <div className="admin">
      <div className="topbar">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="muted">Har 10 second mein apne aap update hota hai</p>
        </div>
        <div className="topbar-actions">
          <Link className="btn btn-primary" to="/admin/scan">
            📷 Scan QR
          </Link>
          <button className="btn btn-ghost" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {/* Upar ke 4 count boxes */}
      <div className="stats">
        <div className="stat">
          <div className="stat-label">Registrations</div>
          <div className="stat-value">{count}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Guests</div>
          <div className="stat-value">{totalGuests}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Total People</div>
          <div className="stat-value">{totalPeople}</div>
        </div>
        <div className="stat stat-success">
          <div className="stat-label">Checked In</div>
          <div className="stat-value">
            {checkedInCount} <span className="muted">/ {count}</span>
          </div>
          <div className="progress">
            <div style={{ width: `${checkedInPercent}%` }} />
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="panel">
        <div className="panel-header">
          <h3>All Registrations</h3>
          <input
            className="input"
            type="search"
            placeholder="🔍 Naam, email ya phone se dhoondho"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            {registrations.length === 0
              ? "Abhi tak koi registration nahi hai."
              : "Is search se koi registration nahi mila."}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Guests</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, index) => (
                  // Entry ho chuki hai to row green (CSS mein .checked-in)
                  <tr key={r._id} className={r.checkedIn ? "checked-in" : ""}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>{r.email}</td>
                    <td>{r.phone}</td>
                    <td>{r.guests || 0}</td>
                    <td>
                      {r.checkedIn ? (
                        <span className="badge badge-success">
                          ✓ Entered {new Date(r.checkedInAt).toLocaleTimeString()}
                        </span>
                      ) : (
                        <span className="badge badge-pending">Pending</span>
                      )}
                    </td>
                    <td className="muted">{new Date(r.createdAt).toLocaleString()}</td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(r._id, r.guests || 0, r.checkedIn)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
