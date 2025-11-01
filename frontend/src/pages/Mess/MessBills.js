import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { toast } from 'react-toastify';

const MessBills = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0,7));
  const [filteredBills, setFilteredBills] = useState([]);

  useEffect(() => {
    fetchBills();
  }, []);

  useEffect(() => {
    filterBillsByMonth();
  }, [selectedMonth, bills]);

  const fetchBills = async () => {
    try {
      const response = await api.get('/mess/bills');
      const payload = response.data?.data;
      setBills(Array.isArray(payload?.bills) ? payload.bills : []);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load bills');
    }
  };

  const filterBillsByMonth = () => {
    if (!selectedMonth) {
      setFilteredBills(bills);
      return;
    }

    const [selectedYear, selectedMonthNum] = selectedMonth.split('-');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const selectedMonthName = monthNames[parseInt(selectedMonthNum) - 1];

    const filtered = bills.filter(bill => {
      return bill.month === selectedMonthName && bill.year.toString() === selectedYear;
    });

    setFilteredBills(filtered);
  };

  const togglePaymentStatus = async (billId, currentStatus) => {
    const newStatus = currentStatus === 'Paid' ? 'Unpaid' : 'Paid';
    
    try {
      const response = await api.put(`/mess/bills/${billId}`, { status: newStatus });
      
      if (response.data.success) {
        // Update the bill in the local state
        setBills(prev => prev.map(bill => 
          bill.id === billId ? { ...bill, status: newStatus } : bill
        ));
        toast.success(`Bill marked as ${newStatus}`);
      }
    } catch (error) {
      console.error('Error updating bill status:', error);
      toast.error(error.response?.data?.message || 'Failed to update bill status');
    }
  };

  return (
    <div style={{padding:'20px'}}>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'30px'}}>
        <div>
          <h1>Mess Bills</h1>
          <p style={{color:'#666'}}>View and manage monthly mess bills</p>
        </div>
        <div style={{display:'flex',gap:'10px',alignItems:'center'}}>
          <input type="month" value={selectedMonth} onChange={(e)=>setSelectedMonth(e.target.value)} style={{padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
        </div>
      </div>
      {loading ? <div style={{textAlign:'center',padding:'60px'}}>Loading...</div> : (
        <div style={{background:'white',borderRadius:'8px',border:'1px solid #ddd'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead style={{background:'#f5f5f5'}}>
              <tr>
                <th style={{padding:'15px',textAlign:'left'}}>Student</th>
                <th style={{padding:'15px',textAlign:'left'}}>SRN</th>
                <th style={{padding:'15px',textAlign:'left'}}>Month</th>
                <th style={{padding:'15px',textAlign:'left'}}>Year</th>
                <th style={{padding:'15px',textAlign:'left'}}>Amount</th>
                <th style={{padding:'15px',textAlign:'left'}}>Status</th>
                <th style={{padding:'15px',textAlign:'center'}}>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{padding:'40px',textAlign:'center',color:'#999'}}>
                    No bills found for {selectedMonth}
                  </td>
                </tr>
              ) : (
                filteredBills.map(bill => (
                <tr key={bill.id} style={{borderTop:'1px solid #f0f0f0'}}>
                  <td style={{padding:'15px'}}>{bill.name}</td>
                  <td style={{padding:'15px',fontFamily:'monospace'}}>{bill.srn}</td>
                  <td style={{padding:'15px'}}>{bill.month}</td>
                  <td style={{padding:'15px'}}>{bill.year}</td>
                  <td style={{padding:'15px',fontWeight:'600'}}>₹{Number(bill.amount).toLocaleString()}</td>
                  <td style={{padding:'15px'}}>
                    <span style={{
                      padding:'4px 12px',
                      borderRadius:'12px',
                      fontSize:'12px',
                      fontWeight:'500',
                      background: bill.status === 'Paid' ? '#e8f5e9' : bill.status === 'Unpaid' ? '#ffebee' : '#fff3e0',
                      color: bill.status === 'Paid' ? '#2e7d32' : bill.status === 'Unpaid' ? '#c62828' : '#e65100'
                    }}>
                      {bill.status}
                    </span>
                  </td>
                  <td style={{padding:'15px',textAlign:'center'}}>
                    <button 
                      onClick={() => togglePaymentStatus(bill.id, bill.status)} 
                      style={{
                        padding:'8px 16px',
                        background: bill.status === 'Paid' ? '#f44336' : '#4CAF50',
                        color:'white',
                        border:'none',
                        borderRadius:'6px',
                        cursor:'pointer',
                        fontSize:'13px',
                        fontWeight:'500',
                        transition:'all 0.3s'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.opacity = '0.9';
                        e.target.style.transform = 'scale(1.05)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.opacity = '1';
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      {bill.status === 'Paid' ? 'Mark Unpaid' : 'Mark Paid'}
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MessBills;
