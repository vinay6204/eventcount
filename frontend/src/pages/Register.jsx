import { useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import api from "../api";
import { checkEmail } from "../utils/email";

function Register() {
  // 1. Form ka data ek object mein rakhte hain
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    guests: 0,
  });

  // 2. Error message dikhane ke liye
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  // Registration ho jaane ke baad backend se aaya data (isme ticketId hai)
  const [ticket, setTicket] = useState(null);
  // Email ki galti (field ke neeche dikhegi) aur typo ka sahi version
  const [emailError, setEmailError] = useState("");
  const [emailSuggestion, setEmailSuggestion] = useState(null);

  // 3. Koi bhi input badle -> uska "name" dekh kar wahi field update karo
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Email dobara type ho raha hai -> purani galti hatao
    if (e.target.name === "email") {
      setEmailError("");
      setEmailSuggestion(null);
    }
  };

  // Email field se bahar click karte hi check karo
  const validateEmail = () => {
    if (!formData.email) return true;
    const { error, suggestion } = checkEmail(formData.email);
    setEmailError(error || "");
    setEmailSuggestion(suggestion);
    return !error;
  };

  // "Kya aapka matlab ...?" par click -> sahi email bhar do
  const applySuggestion = () => {
    setFormData({ ...formData, email: emailSuggestion });
    setEmailError("");
    setEmailSuggestion(null);
  };

  // 4. Submit par backend ko data bhejo
  const handleSubmit = async (e) => {
    e.preventDefault(); // page reload hone se rokta hai
    // Galat email -> server ko bhejo hi mat
    if (!validateEmail()) return;
    setLoading(true);
    setMessage("");

    try {
      const res = await api.post("/registrations", formData);
      setTicket(res.data); // QR dikhane ke liye save karo
      setFormData({ name: "", email: "", phone: "", guests: 0 }); // form khali karo
    } catch (error) {
      setMessage(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // QR ko image (PNG) bana kar download karwao
  const downloadQR = () => {
    const canvas = document.getElementById("ticket-qr");
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `ticket-${ticket.name}.png`;
    link.click();
  };

  // Registration ho gaya -> form ki jagah QR ticket dikhao
  if (ticket) {
    return (
      <div className="page-center">
        <div className="card">
          <div className="card-header">
            <div className="icon-circle">🎉</div>
            <h1>You're registered!</h1>
            <p className="muted">Event par entry ke liye ye QR dikhayein</p>
          </div>

          <div className="ticket-qr">
            <QRCodeCanvas id="ticket-qr" value={ticket.ticketId} size={220} includeMargin />
          </div>

          <div className="ticket-info">
            <strong>{ticket.name}</strong>
            <span>Entry: aap + {ticket.guests} guest</span>
          </div>

          <div className="btn-row">
            <button className="btn btn-primary" onClick={downloadQR}>
              ⬇ Download QR
            </button>
            <button className="btn btn-ghost" onClick={() => setTicket(null)}>
              New Registration
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-center">
      <div className="card">
        <div className="card-header">
          <div className="icon-circle">🎟️</div>
          <h1>Event Registration</h1>
          <p className="muted">Apni details bharein aur entry QR paayein</p>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            Full Name
            <input
              className="input"
              type="text"
              name="name"
              placeholder="Rahul Sharma"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </label>

          <label className="field">
            Email
            <input
              className="input"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              onBlur={validateEmail}
              aria-invalid={!!emailError}
              required
            />
            {emailError && (
              <span className="field-error">
                {emailError}{" "}
                {emailSuggestion && (
                  <button type="button" className="link-btn" onClick={applySuggestion}>
                    Haan, ye use karo
                  </button>
                )}
              </span>
            )}
          </label>

          <label className="field">
            Phone Number
            <input
              className="input"
              type="tel"
              name="phone"
              placeholder="98765 43210"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </label>

          {/* Kitne guest saath aa rahe hain - 0 se 5 tak */}
          <label className="field">
            Guests with you
            <select
              className="input"
              name="guests"
              value={formData.guests}
              onChange={handleChange}
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "Sirf main (0 guest)" : `${n} guest`}
                </option>
              ))}
            </select>
          </label>

          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Register"}
          </button>
        </form>

        {message && <div className="alert alert-error">{message}</div>}
      </div>
    </div>
  );
}

export default Register;
