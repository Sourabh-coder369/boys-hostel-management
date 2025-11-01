import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaArrowLeft, FaUser, FaBed, FaUtensils, FaUserShield, FaCalendar } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import styles from './StudentDetails.module.css';

const StudentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMessModal, setShowMessModal] = useState(false);
  const [messHalls, setMessHalls] = useState([]);
  const [selectedMess, setSelectedMess] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    fetchStudentDetails();
    fetchMessHalls();
  }, [id]);

  const fetchStudentDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/students/${id}`);
      setStudent(response.data.data);
      setSelectedMess(response.data.data.mess_id || '');
    } catch (error) {
      toast.error('Failed to load student details');
      navigate('/students');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessHalls = async () => {
    try {
      const response = await api.get('/mess');
      if (response.data.success) {
        setMessHalls(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load mess halls:', error);
    }
  };

  const handleAssignMess = async () => {
    if (!selectedMess) {
      toast.error('Please select a mess hall');
      return;
    }

    try {
      setAssigning(true);
      const response = await api.post('/mess/assign', {
        srn: student.srn,
        mess_id: selectedMess
      });

      if (response.data.success) {
        toast.success(response.data.message || 'Mess assigned successfully');
        setShowMessModal(false);
        fetchStudentDetails();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign mess');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveMess = async () => {
    if (!window.confirm('Are you sure you want to remove this student from the mess?')) {
      return;
    }

    try {
      const response = await api.delete(`/mess/assign/${student.srn}`);
      if (response.data.success) {
        toast.success('Student removed from mess successfully');
        fetchStudentDetails();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to remove mess assignment');
    }
  };

  if (loading) {
    return <div className={styles.loading}>Loading student details...</div>;
  }

  if (!student) {
    return <div className={styles.error}>Student not found</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => navigate('/students')} className={styles.backButton}>
          <FaArrowLeft /> Back to Students
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.sidebar}>
          <div className={styles.photoCard}>
            <div className={styles.photoPlaceholder}>
              <FaUser />
            </div>
            <h2>{student.name}</h2>
            <p className={styles.enrollment}>{student.srn}</p>
            <div className={styles.badges}>
              <span className={styles.badge}>Batch {student.batch}</span>
              <span className={styles.badge}>{student.course}</span>
            </div>
          </div>

          <div className={styles.quickInfo}>
            <h3>Quick Info</h3>
            <div className={styles.quickInfoItem}>
              <FaBed />
              <div>
                <label>Room</label>
                <span>{student.room_no || 'Not Allocated'}</span>
              </div>
            </div>
            <div className={styles.quickInfoItem}>
              <FaUtensils />
              <div>
                <label>Mess</label>
                <span>{student.mess_name || 'Not Assigned'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.main}>
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><FaUser /> Student Information</h3>
            </div>
            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <label>SRN</label>
                <div className={styles.value}>{student.srn}</div>
              </div>
              <div className={styles.infoItem}>
                <label>Name</label>
                <div className={styles.value}>{student.name}</div>
              </div>
              <div className={styles.infoItem}>
                <label>Batch</label>
                <div className={styles.value}>{student.batch}</div>
              </div>
              <div className={styles.infoItem}>
                <label>Course</label>
                <div className={styles.value}>{student.course}</div>
              </div>
              <div className={styles.infoItem}>
                <label>Registered On</label>
                <div className={styles.value}>
                  <FaCalendar /> {new Date(student.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>

          {student.guardian_name && (
            <div className={styles.section}>
              <h3><FaUserShield /> Local Guardian Information</h3>
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <label>Guardian Name</label>
                  <div className={styles.value}>{student.guardian_name}</div>
                </div>
                <div className={styles.infoItem}>
                  <label>Relation</label>
                  <div className={styles.value}>{student.guardian_relation || 'N/A'}</div>
                </div>
                <div className={styles.infoItem} style={{ gridColumn: '1 / -1' }}>
                  <label>Address</label>
                  <div className={styles.value}>{student.guardian_address || 'N/A'}</div>
                </div>
                <div className={styles.infoItem} style={{ gridColumn: '1 / -1' }}>
                  <label>Contact Information</label>
                  <div className={styles.value}>{student.guardian_contact || 'N/A'}</div>
                </div>
              </div>
            </div>
          )}

          <div className={styles.section}>
            <h3><FaBed /> Room Allocation</h3>
            {student.room_no ? (
              <div className={styles.roomInfo}>
                <div className={styles.roomCard}>
                  <div className={styles.roomNumber}>
                    Room {student.room_no}
                  </div>
                  <div className={styles.allocationDate}>
                    Allocated on: {new Date(student.allocation_date).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.noRoom}>
                <p>No room allocated yet</p>
                <Link to="/rooms" className={styles.allocateBtn}>
                  Allocate Room
                </Link>
              </div>
            )}
          </div>

          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><FaUtensils /> Mess Assignment</h3>
              <button 
                onClick={() => setShowMessModal(true)}
                className={styles.assignBtn}
              >
                {student.mess_name ? 'Change Mess' : 'Assign Mess'}
              </button>
            </div>
            {student.mess_name ? (
              <div className={styles.messInfo}>
                <div className={styles.messCard}>
                  <div className={styles.messName}>{student.mess_name}</div>
                  <div className={styles.messId}>Mess ID: {student.mess_id}</div>
                  <button 
                    onClick={handleRemoveMess}
                    className={styles.removeBtn}
                  >
                    Remove from Mess
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.noMess}>
                <p>No mess assigned yet</p>
                <button 
                  onClick={() => setShowMessModal(true)}
                  className={styles.allocateBtn}
                >
                  Assign Mess
                </button>
              </div>
            )}
          </div>

          <div className={styles.section}>
            <h3>Timeline</h3>
            <div className={styles.timeline}>
              <div className={styles.timelineItem}>
                <div className={styles.timelineDot}></div>
                <div className={styles.timelineContent}>
                  <div className={styles.timelineDate}>
                    {new Date(student.created_at).toLocaleDateString()}
                  </div>
                  <div className={styles.timelineText}>Student registered</div>
                </div>
              </div>
              {student.allocation_date && (
                <div className={styles.timelineItem}>
                  <div className={styles.timelineDot}></div>
                  <div className={styles.timelineContent}>
                    <div className={styles.timelineDate}>
                      {new Date(student.allocation_date).toLocaleDateString()}
                    </div>
                    <div className={styles.timelineText}>
                      Room {student.room_no} allocated
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mess Assignment Modal */}
      {showMessModal && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Assign Mess</h3>
              <button 
                onClick={() => setShowMessModal(false)}
                className={styles.closeBtn}
              >
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label>Student</label>
                <div className={styles.studentInfo}>
                  <strong>{student.name}</strong> ({student.srn})
                </div>
              </div>
              <div className={styles.formGroup}>
                <label htmlFor="messSelect">Select Mess Hall *</label>
                <select
                  id="messSelect"
                  value={selectedMess}
                  onChange={(e) => setSelectedMess(e.target.value)}
                  className={styles.select}
                >
                  <option value="">-- Select Mess --</option>
                  {messHalls.map((mess) => (
                    <option key={mess.mess_id} value={mess.mess_id}>
                      {mess.mess_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button
                onClick={() => setShowMessModal(false)}
                className={styles.cancelBtn}
                disabled={assigning}
              >
                Cancel
              </button>
              <button
                onClick={handleAssignMess}
                className={styles.submitBtn}
                disabled={assigning || !selectedMess}
              >
                {assigning ? 'Assigning...' : 'Assign Mess'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDetails;
