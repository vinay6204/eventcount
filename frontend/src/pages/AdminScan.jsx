import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Html5Qrcode, Html5QrcodeScannerState } from "html5-qrcode";
import api from "../api";

// Chhoti "beep" awaaz (koi mp3 file nahi chahiye, browser khud banata hai)
// success = ek oonchi beep, warning/error = do neechi beep
const beep = (type) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const tones = type === "success" ? [[880, 0]] : [[300, 0], [300, 0.25]];
    tones.forEach(([freq, start]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.2;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + 0.18);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    // awaaz na chale to koi baat nahi
  }
};

function AdminScan() {
  const [scanning, setScanning] = useState(false);
  const [checking, setChecking] = useState(false); // backend se jawab ka intezaar
  // { type: "success" | "warning" | "error", title, detail }
  const [result, setResult] = useState(null);
  const [manualCode, setManualCode] = useState("");
  const scannerRef = useRef(null); // camera scanner object
  const busyRef = useRef(false); // ek scan chal raha ho to doosra mat lo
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

  // Camera ki tasveer wahin rok do (scan ke baad)
  const pauseCamera = () => {
    const scanner = scannerRef.current;
    if (scanner?.getState() === Html5QrcodeScannerState.SCANNING) {
      scanner.pause(true);
    }
  };

  // Camera phir se chalu (agle scan ke liye)
  const resumeCamera = () => {
    const scanner = scannerRef.current;
    if (scanner?.getState() === Html5QrcodeScannerState.PAUSED) {
      scanner.resume();
    }
  };

  // Result dikhao + vibrate + beep
  const showResult = (type, title, detail = "") => {
    setResult({ type, title, detail });
    navigator.vibrate?.(type === "success" ? 200 : [100, 80, 100]);
    beep(type);
  };

  // 1. ticketId backend ko bhejo -> entry mark karo
  const checkIn = async (ticketId) => {
    if (busyRef.current) return;
    busyRef.current = true;

    // Scan hote hi: camera roko, halki vibration, "Checking..." dikhao
    pauseCamera();
    navigator.vibrate?.(50);
    setResult(null);
    setChecking(true);

    try {
      const res = await api.patch(`/registrations/checkin/${encodeURIComponent(ticketId)}`, null, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000, // 15 second mein jawab nahi -> error
      });
      const r = res.data.registration;
      showResult("success", "Entry allowed", `${r.name} + ${r.guests} guest`);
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
        showResult("warning", "QR pehle hi use ho chuka", `${r.name} ne ${time} par entry li thi`);
      } else if (err.code === "ECONNABORTED" || !err.response) {
        showResult("error", "Network slow / band", "Internet check karke dobara scan karein");
      } else {
        showResult("error", "Entry nahi", err.response?.data?.message || "Check-in fail hua");
      }
    } finally {
      setChecking(false);
      // busyRef yahan false NAHI karte - "Agla scan" button dabane par hi agla scan hoga
    }
  };

  // 2. "Agla scan karo" -> result hatao, camera phir chalu
  const nextScan = () => {
    setResult(null);
    busyRef.current = false;
    resumeCamera();
  };

  // 3. Camera start / stop
  const startScanner = async () => {
    setResult(null);
    busyRef.current = false;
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
      showResult(
        "error",
        "Camera start nahi hua",
        "Camera ki permission do, ya neeche code manually daalo"
      );
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
    } catch {
      // camera pehle hi band ho
    }
    setScanning(false);
    setResult(null);
    busyRef.current = false;
  };

  // Logout (scanner ke paas dashboard nahi hai, isliye yahan bhi logout chahiye)
  const handleLogout = async () => {
    await stopScanner();
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/admin/login");
  };

  // 4. Camera na chale to ticket code haath se daal sakte hain
  const handleManual = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    busyRef.current = false;
    checkIn(manualCode.trim());
    setManualCode("");
  };

  // Safed icon (rangeen background par saaf dikhe)
  const icons = { success: "✓", warning: "!", error: "✕" };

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
          {!scanning && !result && !checking && <p className="muted">📷 Camera band hai</p>}

          {/* Camera ke UPAR bada result - phone par turant dikhega */}
          {checking && (
            <div className="scan-overlay scan-checking">
              <div className="scan-icon">⏳</div>
              <div className="scan-title">Checking...</div>
            </div>
          )}

          {result && (
            <div className={`scan-overlay scan-${result.type}`}>
              <div className="scan-icon">{icons[result.type]}</div>
              <div className="scan-title">{result.title}</div>
              {result.detail && <div className="scan-detail">{result.detail}</div>}
              <button className="btn scan-next" onClick={nextScan}>
                {scanning ? "Agla scan karo →" : "OK"}
              </button>
            </div>
          )}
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

        <div className="divider">ya code manually daalo</div>

        <form className="manual-form" onSubmit={handleManual}>
          <input
            className="input"
            type="text"
            placeholder="Ticket code"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={checking}>
            Check In
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminScan;
