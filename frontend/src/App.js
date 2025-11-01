import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Auth/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students/StudentList';
import StudentDetails from './pages/Students/StudentDetails';
import AddStudent from './pages/Students/AddStudent';
import Rooms from './pages/Rooms/RoomList';
import RoomDetails from './pages/Rooms/RoomDetails';
import AddRoom from './pages/Rooms/AddRoom';
import Attendance from './pages/Attendance/AttendanceList';
import TodayAttendance from './pages/Attendance/TodayAttendance';
import MessAttendance from './pages/Mess/MessAttendance';
import MessBills from './pages/Mess/MessBills';
import Unauthorized from './pages/Unauthorized';

function App() {
  return (
    <AuthProvider>
      <Router>
        <ToastContainer 
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            
            {/* Students */}
            <Route path="students" element={<Students />} />
            <Route path="students/add" element={<AddStudent />} />
            <Route path="students/:id" element={<StudentDetails />} />
            
            {/* Rooms */}
            <Route path="rooms" element={<Rooms />} />
            <Route path="rooms/add" element={<AddRoom />} />
            <Route path="rooms/:id" element={<RoomDetails />} />
            
            {/* Attendance */}
            <Route path="attendance" element={<Attendance />} />
            <Route path="attendance/today" element={<TodayAttendance />} />
            
            {/* Mess */}
            <Route path="mess/attendance" element={<MessAttendance />} />
            <Route path="mess/bills" element={<MessBills />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
