import { Routes, Route } from "react-router-dom";
import Register from "./pages/Register";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminScan from "./pages/AdminScan";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Register />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/scan" element={<AdminScan />} />
    </Routes>
  );
}

export default App;