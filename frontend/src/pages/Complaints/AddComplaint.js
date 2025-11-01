import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaUpload } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { toast } from 'react-toastify';

const AddComplaint = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Other',
    priority: 'Medium'
  });

  const handleFileChange = (e) => {
    setFiles(Array.from(e.target.files));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const submitData = new FormData();
      Object.keys(formData).forEach(key => submitData.append(key, formData[key]));
      files.forEach(file => submitData.append('attachments', file));
      
      await api.post('/complaints', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Complaint submitted successfully!');
      navigate('/complaints');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{padding:'20px',maxWidth:'800px',margin:'0 auto'}}>
      <button onClick={() => navigate('/complaints')} style={{padding:'8px 16px',marginBottom:'20px',border:'1px solid #ddd',borderRadius:'6px',background:'white',cursor:'pointer'}}>
        <FaArrowLeft /> Back to Complaints
      </button>
      <h1>Submit Complaint</h1>
      <form onSubmit={handleSubmit} style={{background:'white',padding:'30px',borderRadius:'8px',border:'1px solid #ddd'}}>
        <div style={{marginBottom:'20px'}}>
          <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Title *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e)=>setFormData({...formData,title:e.target.value})}
            placeholder="Brief description of the issue"
            required
            style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}
          />
        </div>
        <div style={{marginBottom:'20px'}}>
          <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Description *</label>
          <textarea
            value={formData.description}
            onChange={(e)=>setFormData({...formData,description:e.target.value})}
            placeholder="Detailed description of the complaint"
            required
            rows="5"
            style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}
          />
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'20px',marginBottom:'20px'}}>
          <div>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Category *</label>
            <select value={formData.category} onChange={(e)=>setFormData({...formData,category:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}>
              <option value="Electrical">Electrical</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Furniture">Furniture</option>
              <option value="Cleaning">Cleaning</option>
              <option value="AC">AC/Cooling</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Priority *</label>
            <select value={formData.priority} onChange={(e)=>setFormData({...formData,priority:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div style={{marginBottom:'20px'}}>
          <label style={{display:'block',marginBottom:'8px',fontWeight:'500'}}>Attachments (optional)</label>
          <div style={{border:'2px dashed #ddd',borderRadius:'8px',padding:'20px',textAlign:'center'}}>
            <FaUpload style={{fontSize:'32px',color:'#999',marginBottom:'10px'}} />
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileChange}
              style={{display:'block',width:'100%',padding:'10px',cursor:'pointer'}}
            />
            {files.length > 0 && (
              <div style={{marginTop:'10px',fontSize:'14px',color:'#666'}}>
                {files.length} file(s) selected
              </div>
            )}
          </div>
        </div>
        <div style={{display:'flex',gap:'15px',justifyContent:'flex-end',paddingTop:'20px',borderTop:'1px solid #f0f0f0'}}>
          <button type="button" onClick={() => navigate('/complaints')} style={{padding:'10px 24px',border:'1px solid #ddd',borderRadius:'6px',background:'white',cursor:'pointer'}}>Cancel</button>
          <button type="submit" disabled={loading} style={{padding:'10px 24px',background:'#4CAF50',color:'white',border:'none',borderRadius:'6px',cursor:'pointer'}}>
            {loading ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddComplaint;
