import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import * as authActions from "./authSlice";

const ADMIN_DEMO_EMAIL = "admin@rcbchampions.in";
const ADMIN_DEMO_PASS = "RCBAdmin@2026";
const ADMIN_DEMO_PIN = "1818";

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authError = useSelector((state) => state.auth?.error);

  const [roleTab, setRoleTab] = useState("CUSTOMER");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [localError, setLocalError] = useState("");

  const handleFillAdminDemo = () => {
    setFullName("RCB Warehouse Admin");
    setEmail(ADMIN_DEMO_EMAIL);
    setPassword(ADMIN_DEMO_PASS);
    setAdminPin(ADMIN_DEMO_PIN);
    setLocalError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError("");

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }

    if (roleTab === "ADMIN") {
      if (email.trim() !== ADMIN_DEMO_EMAIL || password !== ADMIN_DEMO_PASS) {
        setLocalError("Invalid Admin Email or Password.");
        return;
      }
      if (adminPin.trim() !== ADMIN_DEMO_PIN) {
        setLocalError("Invalid Admin Security PIN (Hint: 1818).");
        return;
      }
    }

    const payload = {
      name: fullName.trim() || (roleTab === "ADMIN" ? "RCB Warehouse Admin" : "RCB Fan"),
      email: email.trim(),
      role: roleTab
    };

    const actionCreator = authActions.loginUser || authActions.loginSuccess;
    if (typeof actionCreator === "function") {
      dispatch(actionCreator(payload));
    }

    if (typeof navigate === "function") {
      navigate("/", { replace: true });
    }
  };

  const errorMessage = localError || authError;

  return (
    <div
      className="min-vh-100 d-flex flex-column justify-content-center align-items-center px-3 py-4"
      style={{
        backgroundImage: `linear-gradient(rgba(15, 17, 21, 0.72), rgba(139, 0, 0, 0.55)), url("/rcb/RCB.jpg")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed"
      }}
    >
      <div className="text-center mb-4">
        <div className="d-inline-flex align-items-center gap-2 mb-1">
          <i className="bi bi-shield-shaded text-warning fs-1"></i>
          <h1 className="fw-bold mb-0" style={{ letterSpacing: "1px" }}>
            <span className="text-white">RCB</span>{" "}
            <span style={{ color: "#e51937" }}>CHAMPIONS</span>
          </h1>
        </div>
        <p className="text-warning fw-bold small mb-0" style={{ letterSpacing: "1.5px" }}>
          OFFICIAL CRICKET WAREHOUSE • SECURE GATEWAY
        </p>
      </div>

      <div
        className="card border-0 shadow-lg rounded-4 p-4 w-100"
        style={{
          maxWidth: "430px",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(6px)"
        }}
      >
        <div className="btn-group w-100 mb-4" role="group">
          <button
            type="button"
            className={`btn fw-bold py-2 ${
              roleTab === "CUSTOMER" ? "btn-danger" : "btn-outline-dark"
            }`}
            onClick={() => {
              setRoleTab("CUSTOMER");
              setLocalError("");
            }}
          >
            <i className="bi bi-person-fill me-1"></i> Customer Sign-In
          </button>
          <button
            type="button"
            className={`btn fw-bold py-2 ${
              roleTab === "ADMIN" ? "btn-dark text-warning" : "btn-outline-dark"
            }`}
            onClick={() => {
              setRoleTab("ADMIN");
              setLocalError("");
            }}
          >
            <i className="bi bi-shield-lock-fill me-1"></i> Admin Control
          </button>
        </div>

        <h4 className="fw-bold mb-3">
          {roleTab === "ADMIN" ? "Admin Warehouse Login" : "Sign in to Shop"}
        </h4>

        {errorMessage && (
          <div className="alert alert-danger py-2 small fw-semibold">{errorMessage}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold small">Full Name</label>
            <input
              type="text"
              className="form-control"
              placeholder={roleTab === "ADMIN" ? "RCB Warehouse Admin" : "Username"}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold small">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder={
                roleTab === "ADMIN" ? "admin@rcbchampions.in" : "Enter user Email Address"
              }
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className={roleTab === "ADMIN" ? "mb-3" : "mb-4"}>
            <label className="form-label fw-semibold small">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Min 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {roleTab === "ADMIN" && (
            <div className="mb-4">
              <label className="form-label fw-semibold small">
                Admin Security PIN <span className="text-danger">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="Enter 4-digit Admin PIN"
                maxLength="4"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                required
              />
            </div>
          )}

          <button type="submit" className="btn btn-warning w-100 py-2 fw-bold shadow-sm">
            {roleTab === "ADMIN" ? "Enter Admin Dashboard" : "Continue to RCB Store"}
          </button>
        </form>

        {roleTab === "ADMIN" && (
          <div className="mt-3 p-2 bg-light border rounded-3 small">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <strong className="text-dark">
                <i className="bi bi-key-fill text-danger me-1"></i>Demo Admin Credentials
              </strong>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm py-0 px-2"
                style={{ fontSize: "11px" }}
                onClick={handleFillAdminDemo}
              >
                Auto-Fill
              </button>
            </div>
            <div className="text-muted" style={{ fontSize: "12px", lineHeight: "1.4" }}>
              <div>Email: <code>admin@rcbchampions.in</code></div>
              <div>Pass: <code>RCBAdmin@2026</code> | PIN: <code>1818</code></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}