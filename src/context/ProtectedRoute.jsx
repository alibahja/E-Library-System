
// src/context/ProtectedRoute.jsx (Improved)

import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

const ProtectedRoute = ({ children, adminOnly = false, fallbackPath = "/" }) => {
  const { isAuthenticated, authLoading, isAdmin, user } = useAuth();

  console.log('🛡️ === PROTECTED ROUTE CHECK ===');
  console.log('🛡️ Path: adminOnly?', adminOnly);
  console.log('🛡️ authLoading:', authLoading);
  console.log('🛡️ isAuthenticated:', isAuthenticated);
  console.log('🛡️ user:', user);
  console.log('🛡️ user role:', user?.role);
  console.log('🛡️ isAdmin:', isAdmin);
  console.log('🛡️ Access calculation:', !authLoading && isAuthenticated && (!adminOnly || isAdmin));

  if (authLoading) {
    console.log('🛡️ Showing loading...');
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Checking authentication...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    console.log('🛡️ ❌ Not authenticated, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) {
    console.log('🛡️ ❌ Not admin, redirecting to:', fallbackPath);
    return <Navigate to={fallbackPath} replace />;
  }

  console.log('🛡️ ✅ ACCESS GRANTED!');
  return children;
};

export default ProtectedRoute;