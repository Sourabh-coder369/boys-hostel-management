import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { 
  FaUsers, FaDoorOpen, FaClipboardCheck, FaMoneyBillWave,
  FaTools, FaUserFriends, FaChartLine, FaExclamationTriangle
} from 'react-icons/fa';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const { hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setDashboardData(response.data.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  const stats = [
    {
      title: 'Total Students',
      value: dashboardData?.totalStudents || 0,
      subtitle: `${dashboardData?.studentsWithRoom || 0} allocated to rooms`,
      icon: <FaUsers />,
      color: '#3b82f6',
      link: '/students'
    },
    {
      title: 'Total Rooms',
      value: dashboardData?.totalRooms || 0,
      subtitle: `${dashboardData?.totalOccupied || 0}/${dashboardData?.totalCapacity || 0} beds occupied`,
      icon: <FaDoorOpen />,
      color: '#10b981',
      link: '/rooms'
    },
    {
      title: 'Today\'s Attendance',
      value: `${dashboardData?.attendancePresent || 0}/${dashboardData?.attendanceTotal || 0}`,
      subtitle: `${dashboardData?.attendanceAbsent || 0} absent, ${dashboardData?.attendanceLeave || 0} on leave`,
      icon: <FaClipboardCheck />,
      color: '#f59e0b',
      link: '/attendance/today'
    },
    {
      title: 'Mess Bills',
      value: `₹${(dashboardData?.pendingAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${dashboardData?.pendingBills || 0} unpaid bills`,
      icon: <FaMoneyBillWave />,
      color: '#ef4444',
      link: '/mess/bills'
    }
  ];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-4" style={{ marginBottom: '24px' }}>
        {stats.map((stat, index) => (
          <Link to={stat.link} key={index} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ 
              borderLeft: `4px solid ${stat.color}`,
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '8px' }}>{stat.title}</p>
                  <h3 style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937', marginBottom: '4px' }}>
                    {stat.value}
                  </h3>
                  {stat.subtitle && (
                    <p style={{ fontSize: '12px', color: '#9ca3af' }}>{stat.subtitle}</p>
                  )}
                  {stat.total && (
                    <p style={{ fontSize: '12px', color: '#9ca3af' }}>Total: {stat.total}</p>
                  )}
                </div>
                <div style={{ 
                  fontSize: '32px', 
                  color: stat.color,
                  opacity: 0.8
                }}>
                  {stat.icon}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginTop: '24px' }}>
        <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Quick Actions</h3>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <Link to="/students/add" className="btn btn-primary btn-sm">
            Add Student
          </Link>
          <Link to="/attendance/today" className="btn btn-success btn-sm">
            Mark Attendance
          </Link>
          <Link to="/rooms" className="btn btn-secondary btn-sm">
            Manage Rooms
          </Link>
          <Link to="/mess/bills" className="btn btn-primary btn-sm">
            Mess Bills
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {dashboardData?.mess?.unpaid_bills > 0 && (
        <div className="card" style={{ background: '#fef3c7', borderLeft: '4px solid #f59e0b', marginTop: '20px' }}>
          <div className="flex" style={{ alignItems: 'center', gap: '12px' }}>
            <FaExclamationTriangle style={{ color: '#f59e0b', fontSize: '24px' }} />
            <div>
              <h4 style={{ marginBottom: '4px' }}>Attention Required</h4>
              <p style={{ fontSize: '14px', color: '#92400e' }}>
                There are {dashboardData.mess.unpaid_bills} unpaid mess bills totaling ₹{dashboardData.mess.total_unpaid.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
