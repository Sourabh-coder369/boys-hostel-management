import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FaHome, FaUsers, FaDoorOpen, FaClipboardCheck, 
  FaUtensils, FaSignOutAlt, FaUser
} from 'react-icons/fa';
import styles from './Layout.module.css';

const Layout = () => {
  const { user, logout, hasRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <FaHome />, roles: ['Admin', 'Accountant', 'Caretaker', 'Student', 'Gatekeeper', 'MessStaff'] },
    { path: '/students', label: 'Students', icon: <FaUsers />, roles: ['Admin', 'Accountant', 'Caretaker'] },
    { path: '/rooms', label: 'Rooms', icon: <FaDoorOpen />, roles: ['Admin', 'Accountant', 'Caretaker'] },
    { path: '/attendance/today', label: 'Attendance', icon: <FaClipboardCheck />, roles: ['Admin', 'Gatekeeper', 'MessStaff'] },
    { path: '/mess/attendance', label: 'Mess', icon: <FaUtensils />, roles: ['Admin', 'Accountant', 'MessStaff'] },
  ];

  const filteredNavItems = navItems.filter(item => hasRole(item.roles));

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <h2>Hostel Management</h2>
        </div>
        <ul className={styles.sidebarNav}>
          {filteredNavItems.map(item => (
            <li key={item.path}>
              <Link
                to={item.path}
                className={location.pathname.startsWith(item.path) ? styles.active : ''}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>

      <div className={styles.mainContent}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <h1>Boys Hostel</h1>
          </div>
          <div className={styles.topbarRight}>
            <div 
              className={styles.userMenu}
              onClick={() => setShowUserMenu(!showUserMenu)}
            >
              <div className={styles.userAvatar}>
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div className={styles.userInfo}>
                <span>{user?.username}</span>
                <span className={styles.userRole}>{user?.role}</span>
              </div>
              {showUserMenu && (
                <div className={styles.dropdownMenu}>
                  <button onClick={() => navigate('/profile')}>
                    <FaUser /> Profile
                  </button>
                  <button onClick={handleLogout}>
                    <FaSignOutAlt /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
