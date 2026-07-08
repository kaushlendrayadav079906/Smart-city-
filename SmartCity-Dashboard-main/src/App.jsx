import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import AdminSidebar from "./pages/AdminSidebar";
import CitizenSidebar from "./pages/CitizenSidebar";

// Route Guard for Protected Routes
const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) {
    // Not logged in
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Role not authorized, redirect to their specific home
    if (role === "admin" || role === "analyst") {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/citizen" replace />;
  }

  return children;
};

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin", "analyst"]}>
                <AdminSidebar />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRoles={["citizen"]}>
                <CitizenSidebar />
              </ProtectedRoute>
            }
          />
          {/* Catch-all redirect to login */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;