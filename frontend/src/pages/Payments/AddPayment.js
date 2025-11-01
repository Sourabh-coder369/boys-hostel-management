import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import '../Students/AddStudent.module.css';

const AddPayment = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    student_id: '',
    amount: '',
    payment_method: 'Cash',
    payment_date: new Date().toISOString().split('T')[0],
    for_month: '',
    transaction_id: '',
    notes: ''
  });

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await api.get('/students', { params: { status: 'Active' } });
      setStudents(response.data.data.students);
    } catch (error) {
      toast.error('Failed to load students');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/payments', formData);
      toast.success('Payment recorded successfully!');
      navigate('/payments');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{padding:'20px',maxWidth:'800px',margin:'0 auto'}}>
      <button onClick={() => navigate('/payments')} style={{padding:'8px 16px',marginBottom:'20px',border:'1px solid #ddd',borderRadius:'6px',background:'white',cursor:'pointer'}}>
        <FaArrowLeft /> Back to Payments
      </button>
      <h1>Record Payment</h1>
      <form onSubmit={handleSubmit} style={{background:'white',padding:'30px',borderRadius:'8px',border:'1px solid #ddd'}}>
        <div style={{marginBottom:'20px'}}>
          <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Student *</label>
          <select value={formData.student_id} onChange={(e)=>setFormData({...formData,student_id:e.target.value})} required style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}>
            <option value="">Select Student</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.full_name} - {s.enrollment_number}</option>)}
          </select>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'20px',marginBottom:'20px'}}>
          <div>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Amount *</label>
            <input type="number" value={formData.amount} onChange={(e)=>setFormData({...formData,amount:e.target.value})} required style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
          </div>
          <div>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Payment Method *</label>
            <select value={formData.payment_method} onChange={(e)=>setFormData({...formData,payment_method:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
            </select>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'20px',marginBottom:'20px'}}>
          <div>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Payment Date *</label>
            <input type="date" value={formData.payment_date} onChange={(e)=>setFormData({...formData,payment_date:e.target.value})} required style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
          </div>
          <div>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>For Month</label>
            <input type="month" value={formData.for_month} onChange={(e)=>setFormData({...formData,for_month:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
          </div>
        </div>
        {formData.payment_method !== 'Cash' && (
          <div style={{marginBottom:'20px'}}>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Transaction ID</label>
            <input type="text" value={formData.transaction_id} onChange={(e)=>setFormData({...formData,transaction_id:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
          </div>
        )}
        <div style={{marginBottom:'20px'}}>
          <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Notes</label>
          <textarea value={formData.notes} onChange={(e)=>setFormData({...formData,notes:e.target.value})} rows="3" style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
        </div>
        <div style={{display:'flex',gap:'15px',justifyContent:'flex-end',paddingTop:'20px',borderTop:'1px solid #f0f0f0'}}>
          <button type="button" onClick={() => navigate('/payments')} style={{padding:'10px 24px',border:'1px solid #ddd',borderRadius:'6px',background:'white',cursor:'pointer'}}>Cancel</button>
          <button type="submit" disabled={loading} style={{padding:'10px 24px',background:'#4CAF50',color:'white',border:'none',borderRadius:'6px',cursor:'pointer'}}>
            {loading ? 'Recording...' : 'Record Payment'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddPayment;
