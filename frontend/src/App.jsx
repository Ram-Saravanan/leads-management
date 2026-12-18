import { Routes, Route, Navigate, NavLink } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Login from "./pages/Login";
import Leads from "./pages/Leads";
import Dashboard from "./pages/Dashboard";
import Staff from "./pages/Staff";

// Route guard: not logged in -> /login; wrong role -> back to /leads.
// This is only for UX. The real permission check is on the backend.
function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/leads" replace />;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();
  const isBoss = user && user.role !== "Employee";

  return (
    <>
      {user && (
        <nav className="nav">
          <b>Mini CRM</b>
          <NavLink to="/leads">Leads</NavLink>
          {isBoss && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user.role === "Admin" && <NavLink to="/staff">Staff</NavLink>}
          <span className="grow" />
          <span className="who">{user.name} <small className="badge">{user.role}</small></span>
          <button onClick={logout}>Logout</button>
        </nav>
      )}
      <main className="page">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/leads" replace /> : <Login />} />
          <Route path="/leads" element={<Protected><Leads /></Protected>} />
          <Route path="/dashboard" element={<Protected roles={["Admin", "Manager"]}><Dashboard /></Protected>} />
          <Route path="/staff" element={<Protected roles={["Admin"]}><Staff /></Protected>} />
          <Route path="*" element={<Navigate to="/leads" replace />} />
        </Routes>
      </main>
    </>
  );
}
