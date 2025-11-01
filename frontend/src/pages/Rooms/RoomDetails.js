import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaBed, FaUserPlus, FaUserMinus } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import '../Students/StudentList.module.css';

const RoomDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');

  useEffect(() => {
    fetchRoomDetails();
    fetchUnallocatedStudents();
  }, [id]);

  const fetchRoomDetails = async () => {
    try {
      const response = await api.get(`/rooms/${id}`);
      setRoom(response.data.data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load room details');
      navigate('/rooms');
    }
  };

  const fetchUnallocatedStudents = async () => {
    try {
      const response = await api.get('/students');
      // Filter students who don't have a room_no
      const unallocated = response.data.data.students.filter(s => !s.room_no);
      setStudents(unallocated);
    } catch (error) {
      console.error(error);
    }
  };

  const handleAllocate = async () => {
    if (!selectedStudent) return toast.error('Select a student');
    try {
      await api.post(`/rooms/${room.room_no}/allocate`, {
        srn: selectedStudent
      });
      toast.success('Room allocated!');
      setShowModal(false);
      fetchRoomDetails();
      fetchUnallocatedStudents();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to allocate room');
    }
  };

  const handleDeallocate = async (srn, name) => {
    if (!window.confirm(`Deallocate room for ${name}?`)) return;
    try {
      await api.delete(`/rooms/${room.room_no}/allocate/${srn}`);
      toast.success('Room deallocated!');
      fetchRoomDetails();
      fetchUnallocatedStudents();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to deallocate');
    }
  };

  if (loading) return <div style={{padding:'60px',textAlign:'center'}}>Loading...</div>;

  return (
    <div style={{padding:'20px'}}>
      <button onClick={() => navigate('/rooms')} style={{padding:'8px 16px',marginBottom:'20px',border:'1px solid #ddd',borderRadius:'6px',background:'white',cursor:'pointer'}}>
        <FaArrowLeft /> Back
      </button>
      <div style={{background:'white',padding:'20px',borderRadius:'8px',marginBottom:'20px',border:'1px solid #ddd'}}>
        <h1>Room {room?.room_no}</h1>
        <div style={{display:'flex',gap:'20px',marginTop:'10px',color:'#666'}}>
          <span><strong>Capacity:</strong> {room?.capacity}</span>
          <span><strong>Occupied:</strong> {room?.occupied}/{room?.capacity}</span>
          <span><strong>Status:</strong> <span style={{color:room?.status==='Full'?'#f44336':room?.status==='Partial'?'#ff9800':'#4caf50'}}>{room?.status}</span></span>
        </div>
      </div>

      <div style={{background:'white',padding:'20px',borderRadius:'8px',marginBottom:'20px',border:'1px solid #ddd'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'20px'}}>
          <h2 style={{margin:0}}>Allocated Students</h2>
          {room?.occupied < room?.capacity && (
            <button onClick={() => setShowModal(true)} style={{padding:'8px 16px',background:'#4CAF50',color:'white',border:'none',borderRadius:'6px',cursor:'pointer',display:'flex',alignItems:'center',gap:'8px'}}>
              <FaUserPlus /> Allocate Student
            </button>
          )}
        </div>
        
        {room?.allocations && room.allocations.length > 0 ? (
          <div style={{display:'grid',gap:'15px'}}>
            {room.allocations.map(allocation => (
              <div key={allocation.srn} style={{padding:'15px',border:'1px solid #ddd',borderRadius:'8px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div>
                  <div style={{fontWeight:'600',fontSize:'16px',marginBottom:'4px'}}>{allocation.name}</div>
                  <div style={{fontSize:'14px',color:'#666',marginBottom:'4px'}}><strong>SRN:</strong> {allocation.srn}</div>
                  <div style={{fontSize:'14px',color:'#666'}}>
                    <span><strong>Batch:</strong> {allocation.batch}</span> • 
                    <span style={{marginLeft:'8px'}}><strong>Course:</strong> {allocation.course}</span>
                  </div>
                  <div style={{fontSize:'12px',color:'#999',marginTop:'4px'}}>Allocated: {new Date(allocation.allocation_date).toLocaleDateString()}</div>
                </div>
                <button onClick={() => handleDeallocate(allocation.srn, allocation.name)} style={{padding:'8px 16px',background:'#f44336',color:'white',border:'none',borderRadius:'6px',cursor:'pointer',display:'flex',alignItems:'center',gap:'8px'}}>
                  <FaUserMinus /> Deallocate
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div style={{textAlign:'center',padding:'40px',color:'#999'}}>
            <FaBed style={{fontSize:'48px',marginBottom:'10px',opacity:0.5}} />
            <p>No students allocated to this room yet</p>
          </div>
        )}
      </div>
      {showModal && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000}}>
          <div style={{background:'white',borderRadius:'8px',padding:'30px',width:'450px',maxHeight:'80vh',overflow:'auto'}}>
            <h3 style={{marginBottom:'20px'}}>Allocate Room {room?.room_no}</h3>
            <select value={selectedStudent} onChange={(e)=>setSelectedStudent(e.target.value)} style={{width:'100%',padding:'12px',marginBottom:'20px',border:'1px solid #ddd',borderRadius:'6px',fontSize:'14px'}}>
              <option value="">Select Student</option>
              {students.map(s => (
                <option key={s.srn} value={s.srn}>
                  {s.name} - {s.srn} ({s.batch} {s.course})
                </option>
              ))}
            </select>
            {students.length === 0 && (
              <p style={{color:'#999',marginBottom:'20px',fontSize:'14px'}}>No unallocated students available</p>
            )}
            <div style={{display:'flex',gap:'10px'}}>
              <button onClick={()=>{setShowModal(false);setSelectedStudent('');}} style={{flex:1,padding:'12px',border:'1px solid #ddd',borderRadius:'6px',cursor:'pointer',background:'white'}}>Cancel</button>
              <button onClick={handleAllocate} disabled={!selectedStudent} style={{flex:1,padding:'12px',background:selectedStudent?'#4CAF50':'#ccc',color:'white',border:'none',borderRadius:'6px',cursor:selectedStudent?'pointer':'not-allowed'}}>Allocate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomDetails;
