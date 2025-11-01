import React, { useState, useEffect } from 'react';
import { FaCheck, FaTimes, FaCheckDouble, FaCalendarAlt, FaClipboardCheck } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import styles from './TodayAttendance.module.css';

const TodayAttendance = () => {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [stats, setStats] = useState({ total: 0, present: 0, absent: 0 });
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchTodayAttendance();
  }, [selectedDate]);

  const fetchTodayAttendance = async () => {
    try {
      setLoading(true);
      // Backend /attendance/today returns { success, data: { date, students: [...] } }
      // Note: The backend endpoint currently ignores date parameter and always returns today
      // So we pass the selected date for consistency even though it's not used yet
      const response = await api.get('/attendance/today', {
        params: { date: selectedDate }
      });
      const payload = response.data?.data;
      const students = payload?.students || [];
      setAttendance(students);
      // Compute simple stats from students list
      const present = students.filter(s => s.status === 'Present').length;
      const absent = students.filter(s => s.status === 'Absent').length;
      setStats({ total: students.length, present, absent });
      console.log('[Fetch] Loaded attendance:', { total: students.length, present, absent });
    } catch (error) {
      console.error('[Fetch] Error:', error);
      toast.error('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAttendance = async (srn, currentStatus) => {
    try {
      const newStatus = currentStatus === 'Present' ? 'Absent' : 'Present';
      console.log(`[Toggle] SRN: ${srn}, Current: ${currentStatus}, New: ${newStatus}`);
      
      // Backend expects { srn, date, status }
      const response = await api.post('/attendance', { srn, date: selectedDate, status: newStatus });
      console.log('[Toggle] Response:', response.data);

      if (response.data.success) {
        // Update the attendance list and recalculate stats
        setAttendance(prev => {
          const updatedList = prev.map(item => 
            item.srn === srn ? { ...item, status: newStatus } : item
          );
          
          const present = updatedList.filter(s => s.status === 'Present').length;
          const absent = updatedList.filter(s => s.status === 'Absent').length;
          
          console.log('[Toggle] Updated stats:', { total: updatedList.length, present, absent });
          
          setStats({ 
            total: updatedList.length, 
            present, 
            absent 
          });
          
          return updatedList;
        });

        toast.success(`Marked ${newStatus}`);
      } else {
        throw new Error(response.data.message || 'Failed to update');
      }
    } catch (error) {
      console.error('[Toggle] Error:', error);
      const errorMsg = error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || 'Failed to update attendance';
      toast.error(errorMsg);
    }
  };

  const handleMarkAllPresent = async () => {
    if (!window.confirm('Mark all students as present?')) return;

    try {
      setUpdating(true);
      // Use bulk endpoint: { date, attendances: [{ srn, status }] }
      const attendances = attendance
        .filter(s => s.status !== 'Present')
        .map(s => ({ srn: s.srn, status: 'Present' }));

      await api.post('/attendance/bulk', { date: selectedDate, attendances });
      toast.success('All students marked present!');
      fetchTodayAttendance();
    } catch (error) {
      toast.error('Failed to mark all present');
    } finally {
      setUpdating(false);
    }
  };

  const handleBulkMark = async (status) => {
    const selectedStudents = attendance
      .filter(item => item.status !== status)
      .map(item => item.srn);

    if (selectedStudents.length === 0) {
      toast.info(`All students are already marked ${status}`);
      return;
    }

    if (!window.confirm(`Mark ${selectedStudents.length} students as ${status}?`)) return;

    try {
      setUpdating(true);
      const attendances = selectedStudents.map(srn => ({ srn, status }));
      await api.post('/attendance/bulk', { date: selectedDate, attendances });
      toast.success(`Bulk attendance updated!`);
      fetchTodayAttendance();
    } catch (error) {
      toast.error('Failed to bulk update');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Today's Attendance</h1>
          <p>Mark and manage daily student attendance</p>
        </div>
        <div className={styles.dateControl}>
          <FaCalendarAlt />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
          />
        </div>
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>{stats.total}</div>
          <div className={styles.statLabel}>Total Students</div>
        </div>
        <div className={`${styles.statCard} ${styles.present}`}>
          <div className={styles.statNumber}>{stats.present}</div>
          <div className={styles.statLabel}>Present</div>
        </div>
        <div className={`${styles.statCard} ${styles.absent}`}>
          <div className={styles.statNumber}>{stats.absent}</div>
          <div className={styles.statLabel}>Absent</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>
            {stats.total > 0 ? ((stats.present / stats.total) * 100).toFixed(1) : 0}%
          </div>
          <div className={styles.statLabel}>Attendance Rate</div>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          onClick={handleMarkAllPresent}
          disabled={updating}
          className={styles.bulkBtn}
        >
          <FaCheckDouble /> Mark All Present
        </button>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading attendance...</div>
      ) : attendance.length === 0 ? (
        <div className={styles.emptyState}>
          <FaClipboardCheck size={48} color="#ccc" />
          <p>No students found</p>
          <small>Add students to start marking attendance</small>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Student Name</th>
                <th>SRN</th>
                <th>Room</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map(item => (
                <tr key={item.srn}>
                  <td>
                    <div className={styles.studentInfo}>
                      <div className={styles.photoPlaceholder}>
                        {item.name?.charAt(0) || '?'}
                      </div>
                      <span>{item.name}</span>
                    </div>
                  </td>
                  <td style={{fontFamily:'monospace'}}>{item.srn}</td>
                  <td>
                    {item.room_no ? (
                      `Room ${item.room_no}`
                    ) : (
                      <span className={styles.noRoom}>N/A</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`${styles.status} ${
                        item.status === 'Present' ? styles.present : (item.status === 'Absent' ? styles.absent : '')
                      }`}
                    >
                      {item.status || 'Unmarked'}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleToggleAttendance(item.srn, item.status)}
                      className={`${styles.toggleBtn} ${
                        item.status === 'Present' ? styles.markAbsent : styles.markPresent
                      }`}
                    >
                      {item.status === 'Present' ? (
                        <>
                          <FaTimes /> Mark Absent
                        </>
                      ) : (
                        <>
                          <FaCheck /> Mark Present
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TodayAttendance;
