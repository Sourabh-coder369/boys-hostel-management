import React from 'react';
import { useNavigate } from 'react-router-dom';

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <h1 style={{ fontSize: '72px', color: '#ef4444', marginBottom: '20px' }}>403</h1>
      <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>Access Denied</h2>
      <p style={{ color: '#6b7280', marginBottom: '32px' }}>
        You don't have permission to access this page.
      </p>
      <button 
        className="btn btn-primary"
        onClick={() => navigate('/dashboard')}
      >
        Go to Dashboard
      </button>
    </div>
  );
};

export default Unauthorized;
