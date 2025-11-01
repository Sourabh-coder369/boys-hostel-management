import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaPlus, FaDownload, FaSearch } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import styles from './PaymentList.module.css';

const PaymentList = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    payment_method: ''
  });

  useEffect(() => {
    fetchPayments();
  }, [search, filters]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = {
        search: search || undefined,
        payment_method: filters.payment_method || undefined
      };
      const response = await api.get('/payments', { params });
      setPayments(response.data.data);
    } catch (error) {
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const downloadReceipt = async (id) => {
    try {
      const response = await api.get(`/payments/${id}/receipt`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receipt_${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Receipt downloaded!');
    } catch (error) {
      toast.error('Failed to download receipt');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Payments</h1>
          <p>Track and manage student payments</p>
        </div>
        <Link to="/payments/add" className={styles.addButton}>
          <FaPlus /> Record Payment
        </Link>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchBox}>
          <FaSearch />
          <input
            type="text"
            placeholder="Search by student name, receipt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={filters.payment_method}
          onChange={(e) => setFilters({ ...filters, payment_method: e.target.value })}
          className={styles.filter}
        >
          <option value="">All Methods</option>
          <option value="Cash">Cash</option>
          <option value="Cheque">Cheque</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="UPI">UPI</option>
        </select>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading payments...</div>
      ) : (
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Receipt No</th>
                <th>Date</th>
                <th>Student</th>
                <th>Amount</th>
                <th>Method</th>
                <th>For Month</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(payment => (
                <tr key={payment.id}>
                  <td className={styles.receiptNo}>#{payment.receipt_number}</td>
                  <td>{new Date(payment.payment_date).toLocaleDateString()}</td>
                  <td>{payment.student_name}</td>
                  <td className={styles.amount}>₹{payment.amount.toLocaleString()}</td>
                  <td>
                    <span className={`${styles.method} ${styles[payment.payment_method.toLowerCase().replace(' ', '_')]}`}>
                      {payment.payment_method}
                    </span>
                  </td>
                  <td>{payment.for_month || 'N/A'}</td>
                  <td>
                    <button
                      onClick={() => downloadReceipt(payment.id)}
                      className={styles.downloadBtn}
                    >
                      <FaDownload /> Receipt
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

export default PaymentList;
