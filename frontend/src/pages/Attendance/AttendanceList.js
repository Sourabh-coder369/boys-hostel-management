import React, { useState, useEffect } from 'react';
import { FaCalendar } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';

const AttendanceList = () => {
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    status: ''
  });

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = { date: filters.date };
      if (filters.status) params.status = filters.status;
      
      const response = await api.get('/attendance', { params });
      const payload = response.data;
      if (!payload?.success) {
        throw new Error(payload?.message || 'Server returned an error');
      }
      setRecords(payload.data?.records || []);
    } catch (error) {
        console.log(error)
      // Provide more context to help diagnose issues
      const serverMessage = error?.response?.data?.message;
      const msg = serverMessage || error?.message || 'Failed to load attendance records';
      console.error('Attendance load failed:', error);
      toast.error(`Failed to load attendance${serverMessage ? `: ${serverMessage}` : ''}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchRecords();
  };

  return (
    <div style={{padding:'20px'}}>
      <div style={{marginBottom:'30px'}}>
        <h1>Attendance History</h1>
        <p style={{color:'#666'}}>View attendance records by date</p>
      </div>
      
      <div style={{background:'white',padding:'25px',borderRadius:'8px',border:'1px solid #ddd',marginBottom:'20px'}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr auto',gap:'15px',alignItems:'end'}}>
          <div>
            <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Date</label>
            <input
              type="date"
              value={filters.date}
              onChange={(e)=>setFilters({...filters,date:e.target.value})}
              max={new Date().toISOString().split('T')[0]}
              style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}
            />
          </div>
          <div>
            <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Status</label>
            <select
              value={filters.status}
              onChange={(e)=>setFilters({...filters,status:e.target.value})}
              style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}
            >
              <option value="">All</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Leave">Leave</option>
            </select>
          </div>
          <button onClick={handleSearch} disabled={loading} style={{padding:'10px 20px',background:'#2196F3',color:'white',border:'none',borderRadius:'6px',cursor:'pointer',display:'flex',alignItems:'center',gap:'8px'}}>
            <FaCalendar /> {loading ? 'Loading...' : 'Search'}
          </button>
        </div>
      </div>

      <div style={{background:'white',borderRadius:'8px',border:'1px solid #ddd'}}>
        {records.length > 0 ? (
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead style={{background:'#f5f5f5'}}>
              <tr>
                <th style={{padding:'15px',textAlign:'left'}}>SRN</th>
                <th style={{padding:'15px',textAlign:'left'}}>Student Name</th>
                <th style={{padding:'15px',textAlign:'center'}}>Date</th>
                <th style={{padding:'15px',textAlign:'center'}}>Status</th>
                <th style={{padding:'15px',textAlign:'center'}}>Alert</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr key={index} style={{borderTop:'1px solid #f0f0f0'}}>
                  <td style={{padding:'15px',fontFamily:'monospace',fontSize:'14px'}}>{record.srn}</td>
                  <td style={{padding:'15px'}}>
                    <div style={{fontWeight:'500'}}>{record.name}</div>
                    <div style={{fontSize:'13px',color:'#666'}}>{record.batch} {record.course}</div>
                  </td>
                  <td style={{padding:'15px',textAlign:'center'}}>
                    {new Date(record.date).toLocaleDateString()}
                  </td>
                  <td style={{padding:'15px',textAlign:'center'}}>
                    <span style={{
                      padding:'4px 12px',
                      borderRadius:'12px',
                      fontSize:'13px',
                      fontWeight:'500',
                      background:record.status==='Present'?'#e8f5e9':record.status==='Leave'?'#fff3e0':'#ffebee',
                      color:record.status==='Present'?'#2e7d32':record.status==='Leave'?'#e65100':'#c62828'
                    }}>
                      {record.status}
                    </span>
                  </td>
                  <td style={{padding:'15px',textAlign:'center'}}>
                    {record.absence_alert ? (
                      <span style={{color:'#f44336',fontWeight:'500'}}>⚠ Alert</span>
                    ) : (
                      <span style={{color:'#999'}}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{padding:'60px',textAlign:'center',color:'#999'}}>
            <FaCalendar style={{fontSize:'48px',marginBottom:'15px',opacity:0.5}} />
            <p>No attendance records found for the selected date</p>
            {!loading && <p style={{fontSize:'14px'}}>Try selecting a different date or status filter</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceList;
