// AdminLayout.jsx (updated with status container)
import React, { useState, useEffect } from 'react';
import './AdminLayout.css';

const AdminLayout = ({ children }) => {
  const [activeSection, setActiveSection] = useState('users');
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    checkAPI();
  }, []);

  const checkAPI = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setApiStatus('no-token');
        return;
      }

      const response = await fetch('/api/admin/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setApiStatus('connected');
      } else if (response.status === 401) {
        setApiStatus('unauthorized');
      } else {
        setApiStatus('error');
      }
    } catch (error) {
      setApiStatus('error');
      console.error('API check failed:', error);
    }
  };
  const handlelogout= ()=>{
    localStorage.removeItem('token');
    window.location.href='./login';
  }

  const renderStatus = () => {
    switch (apiStatus) {
      case 'checking':
        return <div className="status checking">Checking API connection...</div>;
      case 'no-token':
        return <div className="status error">No authentication token found. Please log in.</div>;
      case 'unauthorized':
        return <div className="status error">Unauthorized. Please check your admin privileges.</div>;
      case 'error':
        return <div className="status error">Cannot connect to server. Check if the backend is running.</div>;
      case 'connected':
        return <div className="status success">✅ Connected to admin API</div>;
      default:
        return null;
    }
  };

  return (
    <div className="admin-layout">
      <div className="admin-sidebar">
        <h2>Admin Panel</h2>
        <nav className="admin-nav">
          <button 
            className={`nav-button ${activeSection === 'users' ? 'active' : ''}`}
            onClick={() => setActiveSection('users')}
          >
            👥 User Management
          </button>
          <button 
            className={`nav-button ${activeSection === 'books' ? 'active' : ''}`}
            onClick={() => setActiveSection('books')}
          >
            📚 Book Management
          </button>

          
        </nav>
        <div className="logout-section">
    <button 
      className="logout-button"
      onClick={handlelogout}
    >
      🚪 Logout
    </button>
  </div>
        
        <div className="status-container">
          {renderStatus()}
        </div>
      </div>
      
      <div className="admin-content">
        {apiStatus === 'connected' ? children(activeSection) : (
          <div className="api-error">
            <h3>Connection Issue</h3>
            <p>Please ensure:</p>
            <ul>
              <li>You are logged in with an admin account</li>
              <li>The backend server is running on port 5023</li>
              <li>Your token is valid</li>
              <li>Proxy is configured in package.json</li>
            </ul>
            <button onClick={checkAPI} className="btn-primary">
              Retry Connection
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminLayout;