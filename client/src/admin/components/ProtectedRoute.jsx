import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const box = {
  maxWidth: 420,
  margin: "18vh auto 0",
  padding: "28px 24px",
  border: "1px solid #dfe5ec",
  borderRadius: 8,
  background: "#fff",
  textAlign: "center",
  fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  color: "#0d2244",
};

const button = {
  height: 38,
  marginTop: 16,
  padding: "0 18px",
  border: 0,
  borderRadius: 4,
  background: "#0254a0",
  color: "#fff",
  font: "inherit",
  fontSize: 14,
  cursor: "pointer",
};

export default function ProtectedRoute({ children }) {
  const { admin, loading, offline, retry } = useAuth();
  const location = useLocation();
  if (loading) return null;
  // Server unreachable while checking the saved session: keep the session and offer a retry.
  if (!admin && offline) {
    return (
      <div style={box} role="alert">
        <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>Can’t reach the server</h2>
        <p style={{ margin: 0, color: "#5d6b80", fontSize: 14, lineHeight: 1.5 }}>
          Check your internet connection. You are still signed in.
        </p>
        <button type="button" style={button} onClick={retry}>
          Try again
        </button>
      </div>
    );
  }
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}
