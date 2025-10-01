// UserManagement.jsx
import React, { useState, useEffect } from 'react';
import './UserManagement.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [overdueData, setOverdueData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchOverdueAnalysis();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch users`);
      }
      
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

 // Alternative: Use the admin users activity endpoint
// In UserManagement.jsx - Updated fetchOverdueAnalysis function
const fetchOverdueAnalysis = async () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return;

    console.log('🔄 Fetching overdue data using profile logic...');
    
    // Get ALL users first
    const usersResponse = await fetch('/api/admin/users', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const allUsers = await usersResponse.json();

    // For each user, fetch their borrowed books and count overdue
    const overdueMap = {};
    
    for (const user of allUsers) {
      try {
        // Fetch this user's borrowed books (similar to profile)
        const borrowsResponse = await fetch(`/api/admin/users/${user.id}/activity`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (borrowsResponse.ok) {
          const userActivity = await borrowsResponse.json();
          const overdueCount = userActivity.borrowHistory?.filter(book => book.isOverdue).length || 0;
          
          if (overdueCount > 0) {
            overdueMap[user.email] = overdueCount;
            console.log(`📚 User ${user.email} has ${overdueCount} overdue books`);
          }
        }
      } catch (err) {
        console.log(`❌ Error fetching data for user ${user.email}:`, err);
      }
    }
    
    console.log('🗺️ Final Overdue Map:', overdueMap);
    setOverdueData(overdueMap);
    
  } catch (err) {
    console.error('❌ Error in overdue analysis:', err);
  }
};

  const getOverdueCount = (userEmail) => {
    return overdueData[userEmail] || 0;
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newRole)
      });

      if (!response.ok) {
        throw new Error('Failed to update user role');
      }
      
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ));
      
      alert('User role updated successfully');
    } catch (err) {
      setError(err.message);
      alert('Error updating user role: ' + err.message);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete user');
      }
      
      setUsers(users.filter(user => user.id !== userId));
      alert('User deleted successfully');
    } catch (err) {
      setError(err.message);
      alert('Error deleting user: ' + err.message);
    }
  };

  const refreshAllData = () => {
    fetchUsers();
    fetchOverdueAnalysis();
  };

  if (loading) return (
    <div className="loading">
      <div className="spinner"></div>
      Loading users...
    </div>
  );

  return (
    <div className="user-management">
      <div className="section-header">
        <h2>User Management</h2>
        <button onClick={refreshAllData} className="btn-secondary">
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
          <button onClick={refreshAllData} className="btn-retry">
            Try Again
          </button>
        </div>
      )}

      <div className="users-stats">
        <div className="stat-card">
          <h3>Total Users</h3>
          <p>{users.length}</p>
        </div>
        <div className="stat-card">
          <h3>Admins</h3>
          <p>{users.filter(u => u.role === 'admin').length}</p>
        </div>
        <div className="stat-card">
          <h3>Regular Users</h3>
          <p>{users.filter(u => u.role === 'user').length}</p>
        </div>
        <div className="stat-card">
          <h3>Users with Overdue</h3>
          <p>{Object.keys(overdueData).length}</p>
        </div>
      </div>
      
      <div className="users-table-container">
        {users.length === 0 ? (
          <div className="no-data">
            No users found. {error ? 'Check connection and try again.' : 'The user list is empty.'}
          </div>
        ) : (
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Borrows</th>
                <th>Purchases</th>
                <th>Overdue Books</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => {
                const overdueCount = getOverdueCount(user.email);
                return (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>{user.email}</td>
                    <td>
                      <select 
                        value={user.role}
                        onChange={(e) => updateUserRole(user.id, e.target.value)}
                        className="role-select"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td>{user.totalBorrows || 0}</td>
                    <td>{user.totalPurchases || 0}</td>
                    <td>
                      <span className={`overdue-count ${overdueCount > 0 ? 'has-overdue' : 'no-overdue'}`}>
                        {overdueCount}
                        {overdueCount > 0 && (
                          <span className="overdue-warning" title={`${overdueCount} book(s) overdue`}> ⚠️</span>
                        )}
                      </span>
                    </td>
                    <td>
                      <button 
                        className="btn-danger"
                        onClick={() => deleteUser(user.id)}
                        disabled={user.role === 'admin'}
                        title={user.role === 'admin' ? 'Cannot delete admin users' : 'Delete user'}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default UserManagement;