import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { FaEnvelope, FaLock, FaUserShield, FaBuilding } from 'react-icons/fa';
import styles from './Login.module.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);
    
    if (result.success) {
      toast.success('Welcome back!');
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
    
    setLoading(false);
  };

  return (
    <div className={styles.loginContainer}>
      <div className={styles.loginBox}>
        {/* Left Side - Branding */}
        <div className={styles.loginBrand}>
          <div className={styles.brandContent}>
            <div className={styles.brandIcon}>
              <FaBuilding size={60} />
            </div>
            <h1>Boys Hostel</h1>
            <h2>Management System</h2>
            <p>Streamline your hostel operations with our comprehensive management solution</p>
            <div className={styles.features}>
              <div className={styles.feature}>
                <span>✓</span> Student Management
              </div>
              <div className={styles.feature}>
                <span>✓</span> Room Allocation
              </div>
              <div className={styles.feature}>
                <span>✓</span> Attendance Tracking
              </div>
              <div className={styles.feature}>
                <span>✓</span> Payment Management
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className={styles.loginForm}>
          <div className={styles.formContent}>
            <div className={styles.formHeader}>
              <div className={styles.iconBadge}>
                <FaUserShield size={32} />
              </div>
              <h3>Welcome Back</h3>
              <p>Please sign in to your account</p>
            </div>

            {error && (
              <div className={styles.errorMessage}>
                <strong>Error!</strong> {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className={styles.inputGroup}>
                <label htmlFor="email">Email Address</label>
                <div className={styles.inputWrapper}>
                  <FaEnvelope className={styles.inputIcon} />
                  <input
                    id="email"
                    type="email"
                    placeholder="admin@hostel.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="password">Password</label>
                <div className={styles.inputWrapper}>
                  <FaLock className={styles.inputIcon} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className={styles.togglePassword}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button 
                type="submit" 
                className={styles.submitButton}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className={styles.spinner}></span>
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <div className={styles.formFooter}>
              <div className={styles.demoCredentials}>
                <p className={styles.demoTitle}>Demo Credentials</p>
                <div className={styles.credentialBox}>
                  <div className={styles.credentialRow}>
                    <FaEnvelope size={12} />
                    <span>admin@hostel.com</span>
                  </div>
                  <div className={styles.credentialRow}>
                    <FaLock size={12} />
                    <span>admin123</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
