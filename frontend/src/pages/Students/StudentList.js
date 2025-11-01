import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaPlus, FaSearch, FaEdit, FaEye, FaTrash, FaFilter } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import styles from './StudentList.module.css';

const StudentList = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    batch: '',
    course: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, [pagination.page, search, filters]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: search || undefined,
        batch: filters.batch || undefined,
        course: filters.course || undefined
      };

      const response = await api.get('/students', { params });
      setStudents(response.data.data.students);
      setPagination(prev => ({
        ...prev,
        total: response.data.data.total,
        totalPages: response.data.data.totalPages
      }));
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;

    try {
      await api.delete(`/students/${id}`);
      toast.success('Student deleted successfully');
      fetchStudents();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete student');
    }
  };

  const clearFilters = () => {
    setFilters({ batch: '', course: '' });
    setSearch('');
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Students</h1>
          <p>Manage student records and allocations</p>
        </div>
        <Link to="/students/add" className={styles.addButton}>
          <FaPlus /> Add Student
        </Link>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchBox}>
          <FaSearch />
          <input
            type="text"
            placeholder="Search by name or SRN..."
            value={search}
            onChange={handleSearch}
          />
        </div>
        <button 
          className={styles.filterButton}
          onClick={() => setShowFilters(!showFilters)}
        >
          <FaFilter /> Filters
        </button>
      </div>

      {showFilters && (
        <div className={styles.filters}>
          <select name="batch" value={filters.batch} onChange={handleFilterChange}>
            <option value="">All Batches</option>
            <option value="2022">2022</option>
            <option value="2023">2023</option>
            <option value="2024">2024</option>
            <option value="2025">2025</option>
          </select>
          <select name="course" value={filters.course} onChange={handleFilterChange}>
            <option value="">All Courses</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="IT">IT</option>
            <option value="Mechanical">Mechanical</option>
            <option value="Civil">Civil</option>
            <option value="EEE">EEE</option>
          </select>
          <button onClick={clearFilters} className={styles.clearButton}>
            Clear Filters
          </button>
        </div>
      )}

      {loading ? (
        <div className={styles.loading}>Loading students...</div>
      ) : students.length === 0 ? (
        <div className={styles.empty}>
          <p>No students found</p>
          <Link to="/students/add">Add your first student</Link>
        </div>
      ) : (
        <>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>SRN</th>
                  <th>Name</th>
                  <th>Batch</th>
                  <th>Course</th>
                  <th>Room</th>
                  <th>Mess</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map(student => (
                  <tr key={student.id}>
                    <td>
                      <div className={styles.srnCell}>{student.srn}</div>
                    </td>
                    <td>
                      <div className={styles.nameCell}>
                        <div className={styles.name}>{student.name}</div>
                      </div>
                    </td>
                    <td>
                      <span className={styles.badge}>{student.batch}</span>
                    </td>
                    <td>
                      <span className={styles.course}>{student.course}</span>
                    </td>
                    <td>
                      {student.room_no ? (
                        <span className={styles.room}>{student.room_no}</span>
                      ) : (
                        <span className={styles.noRoom}>Not Allocated</span>
                      )}
                    </td>
                    <td>
                      {student.mess_name ? (
                        <span className={styles.mess}>{student.mess_name}</span>
                      ) : (
                        <span className={styles.noMess}>-</span>
                      )}
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <Link to={`/students/${student.id}`} className={styles.viewBtn}>
                          <FaEye /> View
                        </Link>
                        <button 
                          onClick={() => handleDelete(student.id)}
                          className={styles.deleteBtn}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={styles.pagination}>
            <div className={styles.paginationInfo}>
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} students
            </div>
            <div className={styles.paginationButtons}>
              <button
                disabled={pagination.page === 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                Previous
              </button>
              <span className={styles.pageInfo}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={pagination.page === pagination.totalPages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default StudentList;
