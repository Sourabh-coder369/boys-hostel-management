import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaPlus, FaFilter } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';

const ComplaintList = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', category: '' });

  useEffect(() => {
    fetchComplaints();
  }, [filters]);

  const fetchComplaints = async () => {
    try {
      const response = await api.get('/complaints', { params: filters });
      setComplaints(response.data.data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load complaints');
    }
  };

  const statusColors = {
    Open: '#2196F3',
    Assigned: '#FF9800',
    'In Progress': '#9C27B0',
    Resolved: '#4CAF50',
    Closed: '#757575'
  };

  return (
    <div style={{padding:'20px'}}>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'30px'}}>
        <div>
          <h1>Complaints</h1>
          <p style={{color:'#666'}}>Manage maintenance and service requests</p>
        </div>
        <Link to="/complaints/add" style={{display:'flex',alignItems:'center',gap:'8px',padding:'10px 20px',background:'#4CAF50',color:'white',textDecoration:'none',borderRadius:'6px'}}>
          <FaPlus /> Add Complaint
        </Link>
      </div>
      <div style={{display:'flex',gap:'15px',marginBottom:'20px'}}>
        <select value={filters.status} onChange={(e)=>setFilters({...filters,status:e.target.value})} style={{padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}>
          <option value="">All Status</option>
          <option value="Open">Open</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
        <select value={filters.category} onChange={(e)=>setFilters({...filters,category:e.target.value})} style={{padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}>
          <option value="">All Categories</option>
          <option value="Electrical">Electrical</option>
          <option value="Plumbing">Plumbing</option>
          <option value="Furniture">Furniture</option>
          <option value="Cleaning">Cleaning</option>
          <option value="AC">AC</option>
          <option value="Other">Other</option>
        </select>
      </div>
      {loading ? <div style={{textAlign:'center',padding:'60px'}}>Loading...</div> : (
        <div style={{background:'white',borderRadius:'8px',border:'1px solid #ddd'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead style={{background:'#f5f5f5'}}>
              <tr>
                <th style={{padding:'15px',textAlign:'left'}}>ID</th>
                <th style={{padding:'15px',textAlign:'left'}}>Title</th>
                <th style={{padding:'15px',textAlign:'left'}}>Category</th>
                <th style={{padding:'15px',textAlign:'left'}}>Priority</th>
                <th style={{padding:'15px',textAlign:'left'}}>Status</th>
                <th style={{padding:'15px',textAlign:'left'}}>Student</th>
                <th style={{padding:'15px',textAlign:'left'}}>Date</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c.id} style={{borderTop:'1px solid #f0f0f0'}}>
                  <td style={{padding:'15px'}}>#{c.id}</td>
                  <td style={{padding:'15px'}}>{c.title}</td>
                  <td style={{padding:'15px'}}>{c.category}</td>
                  <td style={{padding:'15px'}}>
                    <span style={{padding:'4px 12px',borderRadius:'12px',fontSize:'12px',background:c.priority==='Urgent'?'#ffebee':c.priority==='High'?'#fff3e0':'#e8f5e9',color:c.priority==='Urgent'?'#c62828':c.priority==='High'?'#e65100':'#2e7d32'}}>
                      {c.priority}
                    </span>
                  </td>
                  <td style={{padding:'15px'}}>
                    <span style={{padding:'4px 12px',borderRadius:'12px',fontSize:'12px',background:statusColors[c.status]+'20',color:statusColors[c.status]}}>
                      {c.status}
                    </span>
                  </td>
                  <td style={{padding:'15px'}}>{c.student_name}</td>
                  <td style={{padding:'15px'}}>{new Date(c.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ComplaintList;
