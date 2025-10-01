import React, { createContext, useState, useContext, useEffect } from "react";

export const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authChangeTrigger, setAuthChangeTrigger] = useState(0);

  // Debug function to log current auth state
  const logAuthState = (context) => {
    console.log(`🔐 [${context}] AUTH STATE:`, {
      user: user,
      token: token ? `Exists (${token.length} chars)` : 'None',
      authLoading,
      isAuthenticated: !!token && !!user,
      isAdmin: user?.role === 'admin',
      localStorageUser: localStorage.getItem("user"),
      localStorageToken: localStorage.getItem("token") ? 'Exists' : 'None'
    });
  };

  useEffect(() => {
    console.log('🔐 [AuthProvider] Initializing...');
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    console.log('🔐 [AuthProvider] Stored token:', storedToken ? 'Exists' : 'None');
    console.log('🔐 [AuthProvider] Stored user:', storedUser);

    if (storedToken && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        console.log('🔐 [AuthProvider] Parsed user:', parsedUser);
        
        setToken(storedToken);
        setUser(parsedUser);
        console.log('🔐 [AuthProvider] State set from localStorage');
      } catch (error) {
        console.error('🔐 [AuthProvider] Error parsing stored user data:', error);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        console.log('🔐 [AuthProvider] Cleared invalid storage');
      }
    } else {
      console.log('🔐 [AuthProvider] No stored auth data found');
    }
    
    setAuthLoading(false);
    logAuthState('After Initialization');
  }, []);

  const login = (userData, authToken) => {
    console.log('🔐 [AuthProvider.login] STARTED');
    console.log('🔐 [AuthProvider.login] Received userData:', userData);
    console.log('🔐 [AuthProvider.login] Received token:', authToken ? `Exists (${authToken.length} chars)` : 'None');

    // Validate and ensure role exists
    const userWithRole = {
      ...userData,
      role: userData.role || 'user' // Default role
    };

    console.log('🔐 [AuthProvider.login] User with role:', userWithRole);
    console.log('🔐 [AuthProvider.login] Is admin?', userWithRole.role === 'admin');

    // Update state
    setUser(userWithRole);
    setToken(authToken);
    
    // Update localStorage
    localStorage.setItem("user", JSON.stringify(userWithRole));
    localStorage.setItem("token", authToken);
    
    // Verify storage
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");
    console.log('🔐 [AuthProvider.login] Stored user:', storedUser);
    console.log('🔐 [AuthProvider.login] Stored token:', storedToken ? 'Exists' : 'None');

    // Trigger re-render
    setAuthChangeTrigger(prev => {
      const newValue = prev + 1;
      console.log('🔐 [AuthProvider.login] authChangeTrigger updated to:', newValue);
      return newValue;
    });

    console.log('🔐 [AuthProvider.login] COMPLETED');
    logAuthState('After Login');
  };

  const logout = () => {
    console.log('🔐 [AuthProvider.logout] STARTED');
    
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    
    setAuthChangeTrigger(prev => {
      const newValue = prev + 1;
      console.log('🔐 [AuthProvider.logout] authChangeTrigger updated to:', newValue);
      return newValue;
    });

    console.log('🔐 [AuthProvider.logout] COMPLETED');
    logAuthState('After Logout');
  };

  const isAuthenticated = !!token && !!user;
  const isAdmin = user?.role === 'admin';
  const hasRole = (requiredRole) => user?.role === requiredRole;

  // Log state changes (be careful with this in production)
  useEffect(() => {
    logAuthState('State Update');
  }, [user, token, authLoading, authChangeTrigger]);

  const value = {
    user,
    token,
    login,
    logout,
    authLoading,
    isAuthenticated,
    authChangeTrigger,
    isAdmin,
    hasRole,
    // Add debug function to context for manual testing
    debugAuth: () => logAuthState('Manual Debug Call')
  };

  console.log('🔐 [AuthProvider] Rendering with value:', {
    user: user ? { ...user, token: 'HIDDEN' } : null,
    isAuthenticated,
    isAdmin,
    authLoading
  });

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};