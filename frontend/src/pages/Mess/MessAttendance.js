import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { toast } from 'react-toastify';

const MessAttendance = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const response = await api.get('/mess/assignments');
      setAssignments(response.data?.data || []);
    } catch (error) {
      toast.error('Failed to load mess');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{padding:'20px'}}>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'30px'}}>
        <div>
          <h1>Mess Assignments</h1>
          <p style={{color:'#666'}}>Current student-to-mess assignments</p>
        </div>
      </div>
      {loading ? <div style={{textAlign:'center',padding:'60px'}}>Loading...</div> : (
        <div style={{background:'white',borderRadius:'8px',border:'1px solid #ddd'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead style={{background:'#f5f5f5'}}>
              <tr>
                <th style={{padding:'15px',textAlign:'left'}}>SRN</th>
                <th style={{padding:'15px',textAlign:'left'}}>Student Name</th>
                <th style={{padding:'15px',textAlign:'left'}}>Mess</th>
                <th style={{padding:'15px',textAlign:'left'}}>Assigned On</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map(item => (
                <tr key={`${item.srn}-${item.mess_id}`} style={{borderTop:'1px solid #f0f0f0'}}>
                  <td style={{padding:'15px',fontFamily:'monospace'}}>{item.srn}</td>
                  <td style={{padding:'15px'}}>{item.name}</td>
                  <td style={{padding:'15px'}}>{item.mess_name}</td>
                  <td style={{padding:'15px'}}>{item.created_at ? new Date(item.created_at).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MessAttendance;
