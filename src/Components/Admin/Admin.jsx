// Admin.jsx
import React from 'react';
import AdminLayout from './AdminLayout';
import UserManagement from './UserManagement';
import BookManagement from './BookManagement';
import './Admin.css';

const Admin = () => {
  const renderSection = (activeSection) => {
    switch (activeSection) {
      case 'users':
        return <UserManagement />;
      case 'books':
        return <BookManagement />;
      default:
        return <UserManagement />;
    }
  };

  return (
    <div className="admin-page">
      <h1>Library Management System - Admin</h1>
      <AdminLayout>
        {renderSection}
      </AdminLayout>
    </div>
  );
};

export default Admin;