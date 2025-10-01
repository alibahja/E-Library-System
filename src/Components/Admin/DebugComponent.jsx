// DebugComponent.jsx (temporary)
import React, { useState, useEffect } from 'react';

const DebugComponent = () => {
  const [debugInfo, setDebugInfo] = useState({});

  useEffect(() => {
    const token = localStorage.getItem('token');
    
    // Test the API endpoint directly
    fetch('/api/admin/users')
      .then(response => {
        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));
        
        return response.text().then(text => {
          console.log('Response text (first 500 chars):', text.substring(0, 500));
          
          setDebugInfo({
            tokenExists: !!token,
            tokenLength: token?.length,
            responseStatus: response.status,
            contentType: response.headers.get('content-type'),
            responsePreview: text.substring(0, 500)
          });
        });
      })
      .catch(error => {
        console.error('Fetch error:', error);
        setDebugInfo({
          error: error.message,
          tokenExists: !!token
        });
      });
  }, []);

  return (
    <div style={{ padding: '20px', background: '#fff3cd', border: '1px solid #ffeaa7' }}>
      <h3>Debug Information:</h3>
      <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
    </div>
  );
};

// Add this temporarily to your Admin component