import React, { useState, useEffect } from 'react';
import { FaSignInAlt, FaSignOutAlt } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';

const VisitorList = () => {
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    student_id: '',
    visitor_name: '',
    visitor_phone: '',
    purpose: '',
    id_proof_type: 'Aadhar'
  });

  useEffect(() => {
    fetchVisitors();
    fetchStudents();
  }, []);

  const fetchVisitors = async () => {
    try {
      const response = await api.get('/visitors');
      setVisitors(response.data.data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load visitors');
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await api.get('/students', { params: { status: 'Active' } });
      setStudents(response.data.data.students);
    } catch (error) {
      console.error(error);
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    try {
      await api.post('/visitors/check-in', formData);
      toast.success('Visitor checked in!');
      setShowCheckIn(false);
      fetchVisitors();
      setFormData({ student_id: '', visitor_name: '', visitor_phone: '', purpose: '', id_proof_type: 'Aadhar' });
    } catch (error) {
      toast.error('Failed to check in');
    }
  };

  const handleCheckOut = async (id) => {
    try {
      await api.post(`/visitors/${id}/check-out`);
      toast.success('Visitor checked out!');
      fetchVisitors();
    } catch (error) {
      toast.error('Failed to check out');
    }
  };

  return (
    <div style={{padding:'20px'}}>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'30px'}}>
        <div>
          <h1>Visitor Management</h1>
          <p style={{color:'#666'}}>Track visitor check-ins and check-outs</p>
        </div>
        <button onClick={()=>setShowCheckIn(true)} style={{padding:'10px 20px',background:'#4CAF50',color:'white',border:'none',borderRadius:'6px',cursor:'pointer'}}>
          <FaSignInAlt /> Check In Visitor
        </button>
      </div>
      {loading ? <div style={{textAlign:'center',padding:'60px'}}>Loading...</div> : (
        <div style={{background:'white',borderRadius:'8px',border:'1px solid #ddd'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead style={{background:'#f5f5f5'}}>
              <tr>
                <th style={{padding:'15px',textAlign:'left'}}>Visitor Name</th>
                <th style={{padding:'15px',textAlign:'left'}}>Phone</th>
                <th style={{padding:'15px',textAlign:'left'}}>Meeting</th>
                <th style={{padding:'15px',textAlign:'left'}}>Purpose</th>
                <th style={{padding:'15px',textAlign:'left'}}>Check In</th>
                <th style={{padding:'15px',textAlign:'left'}}>Check Out</th>
                <th style={{padding:'15px',textAlign:'left'}}>Action</th>
              </tr>
            </thead>
            <tbody>
              {visitors.map(v => (
                <tr key={v.id} style={{borderTop:'1px solid #f0f0f0',background:v.check_out_time?'#fff':'#e8f5e9'}}>
                  <td style={{padding:'15px',fontWeight:'500'}}>{v.visitor_name}</td>
                  <td style={{padding:'15px'}}>{v.visitor_phone}</td>
                  <td style={{padding:'15px'}}>{v.student_name}</td>
                  <td style={{padding:'15px'}}>{v.purpose}</td>
                  <td style={{padding:'15px'}}>{new Date(v.check_in_time).toLocaleString()}</td>
                  <td style={{padding:'15px'}}>{v.check_out_time ? new Date(v.check_out_time).toLocaleString() : <span style={{color:'#4CAF50',fontWeight:'500'}}>Active</span>}</td>
                  <td style={{padding:'15px'}}>
                    {!v.check_out_time && (
                      <button onClick={()=>handleCheckOut(v.id)} style={{padding:'6px 12px',background:'#f44336',color:'white',border:'none',borderRadius:'4px',cursor:'pointer',fontSize:'13px'}}>
                        <FaSignOutAlt /> Check Out
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showCheckIn && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000}}>
          <form onSubmit={handleCheckIn} style={{background:'white',borderRadius:'8px',padding:'30px',width:'500px'}}>
            <h3>Check In Visitor</h3>
            <div style={{marginBottom:'15px'}}>
              <label style={{display:'block',marginBottom:'5px'}}>Student *</label>
              <select value={formData.student_id} onChange={(e)=>setFormData({...formData,student_id:e.target.value})} required style={{width:'100%',padding:'8px',border:'1px solid #ddd',borderRadius:'4px'}}>
                <option value="">Select Student</option>
                {students.map(s=><option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
            <div style={{marginBottom:'15px'}}>
              <label style={{display:'block',marginBottom:'5px'}}>Visitor Name *</label>
              <input type="text" value={formData.visitor_name} onChange={(e)=>setFormData({...formData,visitor_name:e.target.value})} required style={{width:'100%',padding:'8px',border:'1px solid #ddd',borderRadius:'4px'}} />
            </div>
            <div style={{marginBottom:'15px'}}>
              <label style={{display:'block',marginBottom:'5px'}}>Visitor Phone *</label>
              <input type="tel" value={formData.visitor_phone} onChange={(e)=>setFormData({...formData,visitor_phone:e.target.value})} required style={{width:'100%',padding:'8px',border:'1px solid #ddd',borderRadius:'4px'}} />
            </div>
            <div style={{marginBottom:'15px'}}>
              <label style={{display:'block',marginBottom:'5px'}}>Purpose</label>
              <input type="text" value={formData.purpose} onChange={(e)=>setFormData({...formData,purpose:e.target.value})} style={{width:'100%',padding:'8px',border:'1px solid #ddd',borderRadius:'4px'}} />
            </div>
            <div style={{display:'flex',gap:'10px'}}>
              <button type="button" onClick={()=>setShowCheckIn(false)} style={{flex:1,padding:'10px',border:'1px solid #ddd',borderRadius:'6px',cursor:'pointer'}}>Cancel</button>
              <button type="submit" style={{flex:1,padding:'10px',background:'#4CAF50',color:'white',border:'none',borderRadius:'6px',cursor:'pointer'}}>Check In</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default VisitorList;
