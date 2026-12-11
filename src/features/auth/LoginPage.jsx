import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import * as authActions from "./authSlice";

const ADMIN_DEMO = {
  name: "RCB Warehouse Admin",
  email: "admin@rcbchampions.in",
  password: "RCBAdmin@2026",
  pin: "1818"
};

const EMPTY_FORM = { name: "", email: "", password: "", pin: "" };

const ROLE_TABS = [
  { id: "CUSTOMER", label: "Customer Sign-In", icon: "bi-person-fill", activeClass: "btn-danger" },
  { id: "ADMIN", label: "Admin Control", icon: "bi-shield-lock-fill", activeClass: "btn-dark text-warning" }
];

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authError = useSelector((state) => state.auth?.error);

  const [roleTab, setRoleTab] = useState("CUSTOMER");
  const [form, setForm] = useState(EMPTY_FORM);
  const [localError, setLocalError] = useState("");
  const isAdmin = roleTab === "ADMIN";

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const switchRole = (role) => {
    setRoleTab(role);
    setLocalError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError("");

    if (form.password.length < 6) return setLocalError("Password must be at least 6 characters.");
    if (isAdmin) {
      if (form.email.trim() !== ADMIN_DEMO.email || form.password !== ADMIN_DEMO.password) {
        return setLocalError("Invalid Admin Email or Password.");
      }
      if (form.pin.trim() !== ADMIN_DEMO.pin) {
        return setLocalError("Invalid Admin Security PIN (Hint: 1818).");
      }
    }

    const actionCreator = authActions.loginUser || authActions.loginSuccess;
    if (typeof actionCreator === "function") {
      dispatch(
        actionCreator({
          name: form.name.trim() || (isAdmin ? ADMIN_DEMO.name : "RCB Fan"),
          email: form.email.trim(),
          role: roleTab
        })
      );
    }
    navigate("/", { replace: true });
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
            <span className="text-white">RCB</span> <span style={{ color: "#e51937" }}>CHAMPIONS</span>
          </h1>
        </div>
        <p className="text-warning fw-bold small mb-0" style={{ letterSpacing: "1.5px" }}>
          OFFICIAL CRICKET WAREHOUSE • SECURE GATEWAY
        </p>
      </div>

      <div
        className="card border-0 shadow-lg rounded-4 p-4 w-100"
        style={{ maxWidth: "430px", backgroundColor: "rgba(255, 255, 255, 0.96)", backdropFilter: "blur(6px)" }}
      >
        <div className="btn-group w-100 mb-4" role="group">
          {ROLE_TABS.map(({ id, label, icon, activeClass }) => (
            <button
              key={id}
              type="button"
              className={`btn fw-bold py-2 ${roleTab === id ? activeClass : "btn-outline-dark"}`}
              onClick={() => switchRole(id)}
            >
              <i className={`bi ${icon} me-1`}></i> {label}
            </button>
          ))}
        </div>

        <h4 className="fw-bold mb-3">{isAdmin ? "Admin Warehouse Login" : "Sign in to Shop"}</h4>

        {errorMessage && <div className="alert alert-danger py-2 small fw-semibold">{errorMessage}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold small">Full Name</label>
            <input
              type="text"
              className="form-control"
              placeholder={isAdmin ? ADMIN_DEMO.name : "Username"}
              value={form.name}
              onChange={setField("name")}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold small">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder={isAdmin ? ADMIN_DEMO.email : "Enter user Email Address"}
              value={form.email}
              onChange={setField("email")}
              required
            />
          </div>

          <div className={isAdmin ? "mb-3" : "mb-4"}>
            <label className="form-label fw-semibold small">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Min 6 characters"
              value={form.password}
              onChange={setField("password")}
              required
            />
          </div>

          {isAdmin && (
            <div className="mb-4">
              <label className="form-label fw-semibold small">
                Admin Security PIN <span className="text-danger">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="Enter 4-digit Admin PIN"
                maxLength="4"
                value={form.pin}
                onChange={setField("pin")}
                required
              />
            </div>
          )}

          <button type="submit" className="btn btn-warning w-100 py-2 fw-bold shadow-sm">
            {isAdmin ? "Enter Admin Dashboard" : "Continue to RCB Store"}
          </button>
        </form>

        {isAdmin && (
          <div className="mt-3 p-2 bg-light border rounded-3 small">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <strong className="text-dark">
                <i className="bi bi-key-fill text-danger me-1"></i>Demo Admin Credentials
              </strong>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm py-0 px-2"
                style={{ fontSize: "11px" }}
                onClick={() => { setForm(ADMIN_DEMO); setLocalError(""); }}
              >
                Auto-Fill
              </button>
            </div>
            <div className="text-muted" style={{ fontSize: "12px", lineHeight: "1.4" }}>
              <div>Email: <code>{ADMIN_DEMO.email}</code></div>
              <div>Pass: <code>{ADMIN_DEMO.password}</code> | PIN: <code>{ADMIN_DEMO.pin}</code></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}