import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import styles from './AddStudent.module.css';

const AddStudent = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    srn: '',
    name: '',
    batch: '2024',
    course: 'CSE'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.srn || !formData.name) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      await api.post('/students', formData);
      toast.success('Student added successfully!');
      navigate('/students');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add student');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => navigate('/students')} className={styles.backButton}>
          <FaArrowLeft /> Back to Students
        </button>
        <h1>Add New Student</h1>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.section}>
          <h3>Student Information</h3>
          
          <div className={styles.field}>
            <label>SRN (Student Registration Number) *</label>
            <input
              type="text"
              name="srn"
              value={formData.srn}
              onChange={handleChange}
              placeholder="e.g., PES2UG24CS001"
              required
            />
            <small>Format: PES2UG[Year][Course][Number]</small>
          </div>

          <div className={styles.field}>
            <label>Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter student's full name"
              required
            />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Batch *</label>
              <select
                name="batch"
                value={formData.batch}
                onChange={handleChange}
                required
              >
                <option value="2022">2022</option>
                <option value="2023">2023</option>
                <option value="2024">2024</option>
                <option value="2025">2025</option>
              </select>
            </div>
            <div className={styles.field}>
              <label>Course *</label>
              <select
                name="course"
                value={formData.course}
                onChange={handleChange}
                required
              >
                <option value="CSE">Computer Science Engineering (CSE)</option>
                <option value="ECE">Electronics & Communication (ECE)</option>
                <option value="IT">Information Technology (IT)</option>
                <option value="Mechanical">Mechanical Engineering</option>
                <option value="Civil">Civil Engineering</option>
                <option value="EEE">Electrical & Electronics (EEE)</option>
              </select>
            </div>
          </div>

        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => navigate('/students')}
            className={styles.cancelButton}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className={styles.submitButton}
          >
            {loading ? 'Adding Student...' : 'Add Student'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddStudent;
