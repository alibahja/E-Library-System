// src/components/LoginState/Loginstate.jsx
import React, { useState ,useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext'; // ← IMPORT AuthContext
import './Loginstate.css';

const Loginstate = ({ intro, intro_desc, intro2, desc2, desc3, desc4, isLogin }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const { showSuccess, showError } = useNotification();
  const { login, isAuthenticated, user } = useAuth(); // ← use AuthContext login function
  const navigate = useNavigate();


  useEffect(() => {
    if (isAuthenticated && pendingNavigation) {
      console.log('🎯 Effect: Navigating to', pendingNavigation);
      navigate(pendingNavigation);
      setPendingNavigation(null); // Reset
    }
  }, [isAuthenticated, pendingNavigation, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const endpoint = isLogin ? 'login' : 'register';
      const url = `http://localhost:5023/api/users/${endpoint}`;

      const requestBody = { Email: email, passwordHash: password };
      console.log('Sending to:', url, requestBody);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Success:', data);

        if (isLogin) {
          // Use AuthContext login function
          login(data, data.token); // ← THIS UPDATES CONTEXT AND localStorage
          const userRole = data.role ; 
          console.log('User role detected:', userRole);
          // Set pending navigation instead of navigating immediately
          const targetPath = userRole === 'admin' ? '/admin' : '/profile';
          setPendingNavigation(targetPath);
          
          showSuccess('Login successful! Redirecting...', 3000);
          
        } else {
          showSuccess('Registration successful! Please login.', 3000, () => {
            navigate('/login');
          });
        }
      } else {
        const error = await response.text();
        showError(`Error: ${error}`);
      }
    } catch (error) {
      console.error('Network error:', error);
      showError('Network error. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-info-section">
        <h2>{intro}</h2>
        <p>{intro_desc}</p>
      </div>

      <div className="auth-card">
        <p className="login-instruction">{intro2}</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className={`auth-btn ${isLoading ? 'loading' : ''}`}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <div className="button-spinner"></div>
                {isLogin ? 'Signing In...' : 'Creating Account...'}
              </>
            ) : (
              intro
            )}
          </button>
        </form>

        <p className="redirect-text">
          {desc2} <a href={desc4}>{desc3}</a>.
        </p>
      </div>
    </div>
  );
};

export default Loginstate;

