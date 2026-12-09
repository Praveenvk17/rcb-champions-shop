import { useSelector, useDispatch } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { logoutUser } from "../features/auth/authSlice";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, token, expiresAt } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const location = useLocation();

  // Check 1: Session expired? Auto-logout & redirect to Login
  if (user && expiresAt && Date.now() > expiresAt) {
    dispatch(logoutUser());
    return <Navigate to="/login" state={{ from: location, expired: true }} replace />;
  }

  // Check 2: Not authenticated? Force Amazon-style Login Gate
  if (!user || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check 3: Role-Based Access Control (RBAC)
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}