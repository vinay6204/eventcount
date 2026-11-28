import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api";

function AdminScan() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null); // { type: "success" | "warning" | "error", text }
  const [manualCode, setManualCode] = useState("");
  const scannerRef = useRef(null); // camera scanner object
  const busyRef = useRef(false); // ek QR ko baar-baar process hone se rokta hai
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role"); // "admin" ya "scanner"

  // Token nahi hai -> login page
  useEffect(() => {
    if (!token) navigate("/admin/login");
  }, [token, navigate]);

  // Page band ho to camera bhi band karo
  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // 1. ticketId backend ko bhejo -> entry mark karo
  const checkIn = async (ticketId) => {
    if (busyRef.current) return;
    busyRef.current = true;

    try {
      const res = await api.patch(`/registrations/checkin/${ticketId}`, null, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const r = res.data.registration;
      setResult({ type: "success", text: `✅ Entry allowed: ${r.name} + ${r.guests} guest` });
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        navigate("/admin/login");
        return;
      }
      if (status === 409) {
        const r = err.response.data.registration;
        const time = new Date(r.checkedInAt).toLocaleTimeString();
        setResult({ type: "warning", text: `⚠️ ${r.name} pehle hi ${time} par entry le chuke hain` });
      } else {
        setResult({ type: "error", text: `❌ ${err.response?.data?.message || "Check-in fail hua"}` });
      }
    } finally {
      // 3 second baad agla QR scan ho sakta hai
      setTimeout(() => {
        busyRef.current = false;
      }, 3000);
    }
  };

  // 2. Camera start / stop
  const startScanner = async () => {
    setResult(null);
    const scanner = new Html5Qrcode("reader");
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: "environment" }, // phone ka peeche wala camera
        { fps: 10, qrbox: 250 },
        (decodedText) => checkIn(decodedText) // QR mila -> check-in
      );
      setScanning(true);
    } catch {
      setResult({
        type: "error",
        text: "❌ Camera start nahi hua. Permission do, ya neeche code manually daalo.",
      });
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current?.isScanning) {
      await scannerRef.current.stop();
    }
    setScanning(false);
  };

  // Logout (scanner ke paas dashboard nahi hai, isliye yahan bhi logout chahiye)
  const handleLogout = async () => {
    await stopScanner();
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/admin/login");
  };

  // 3. Camera na chale to ticket code haath se daal sakte hain
  const handleManual = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    busyRef.current = false;
    checkIn(manualCode.trim());
    setManualCode("");
  };

  return (
    <div className="page-center">
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="topbar" style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 22 }}>Scan Entry QR</h1>
          {/* Dashboard sirf admin ke liye. Scanner ko sirf logout dikhega */}
          {role === "admin" ? (
            <Link className="btn btn-ghost btn-sm" to="/admin">
              ← Dashboard
            </Link>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          )}
        </div>

        <div className="scanner-box">
          {/* Camera ka video yahan dikhega (is div ko khali rakhna, library khud bharti hai) */}
          <div id="reader" style={{ width: "100%" }} />
          {!scanning && <p className="muted">📷 Camera band hai</p>}
        </div>

        {scanning ? (
          <button className="btn btn-ghost btn-block" onClick={stopScanner}>
            Stop Camera
          </button>
        ) : (
          <button className="btn btn-primary btn-block" onClick={startScanner}>
            Start Camera
          </button>
        )}

        {/* Scan ka result: hara / peela / laal */}
        {result && <div className={`alert alert-lg alert-${result.type}`}>{result.text}</div>}

        <div className="divider">ya code manually daalo</div>

        <form className="manual-form" onSubmit={handleManual}>
          <input
            className="input"
            type="text"
            placeholder="Ticket code"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            Check In
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminScan;
