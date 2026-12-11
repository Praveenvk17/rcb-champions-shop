import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { logoutUser } from "../features/auth/authSlice";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, token, expiresAt } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const location = useLocation();
  const isExpired = Boolean(user && expiresAt && Date.now() > expiresAt);

  useEffect(() => {
    if (isExpired) dispatch(logoutUser());
  }, [isExpired, dispatch]);

  if (isExpired || !user || !token) {
    return <Navigate to="/login" state={{ from: location, ...(isExpired && { expired: true }) }} replace />;
  }

  return allowedRoles && !allowedRoles.includes(user.role) ? <Navigate to="/" replace /> : <Outlet />;
}