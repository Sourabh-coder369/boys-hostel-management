import React, { useState, useEffect } from 'react';
import { FaSave } from 'react-icons/fa';
import api from '../utils/api';
import { toast } from 'react-toastify';

const Settings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    hostel_name: '',
    mess_rate_per_day: '',
    late_fee_per_day: '',
    hostel_address: '',
    contact_email: '',
    contact_phone: ''
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      const data = response.data.data.reduce((acc, setting) => {
        acc[setting.setting_key] = setting.setting_value;
        return acc;
      }, {});
      setSettings(data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load settings');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = Object.entries(settings).map(([key, value]) => ({
        setting_key: key,
        setting_value: value
      }));
      
      for (const update of updates) {
        await api.put(`/settings/${update.setting_key}`, { setting_value: update.setting_value });
      }
      
      toast.success('Settings saved successfully!');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{textAlign:'center',padding:'60px'}}>Loading...</div>;

  return (
    <div style={{padding:'20px',maxWidth:'800px',margin:'0 auto'}}>
      <div style={{marginBottom:'30px'}}>
        <h1>System Settings</h1>
        <p style={{color:'#666'}}>Configure hostel and system settings</p>
      </div>
      <div style={{background:'white',padding:'30px',borderRadius:'8px',border:'1px solid #ddd'}}>
        <div style={{marginBottom:'25px'}}>
          <h3 style={{marginBottom:'20px',paddingBottom:'10px',borderBottom:'2px solid #f0f0f0'}}>Hostel Information</h3>
          <div style={{marginBottom:'15px'}}>
            <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Hostel Name</label>
            <input type="text" value={settings.hostel_name} onChange={(e)=>setSettings({...settings,hostel_name:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
          </div>
          <div style={{marginBottom:'15px'}}>
            <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Hostel Address</label>
            <textarea value={settings.hostel_address} onChange={(e)=>setSettings({...settings,hostel_address:e.target.value})} rows="3" style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'15px'}}>
            <div>
              <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Contact Email</label>
              <input type="email" value={settings.contact_email} onChange={(e)=>setSettings({...settings,contact_email:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
            </div>
            <div>
              <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Contact Phone</label>
              <input type="tel" value={settings.contact_phone} onChange={(e)=>setSettings({...settings,contact_phone:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
            </div>
          </div>
        </div>
        <div style={{marginBottom:'25px'}}>
          <h3 style={{marginBottom:'20px',paddingBottom:'10px',borderBottom:'2px solid #f0f0f0'}}>Billing Settings</h3>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'15px'}}>
            <div>
              <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Mess Rate (Per Day)</label>
              <input type="number" value={settings.mess_rate_per_day} onChange={(e)=>setSettings({...settings,mess_rate_per_day:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
            </div>
            <div>
              <label style={{display:'block',marginBottom:'5px',fontWeight:'500'}}>Late Fee (Per Day)</label>
              <input type="number" value={settings.late_fee_per_day} onChange={(e)=>setSettings({...settings,late_fee_per_day:e.target.value})} style={{width:'100%',padding:'10px',border:'1px solid #ddd',borderRadius:'6px'}} />
            </div>
          </div>
        </div>
        <div style={{display:'flex',justifyContent:'flex-end',paddingTop:'20px',borderTop:'1px solid #f0f0f0'}}>
          <button onClick={handleSave} disabled={saving} style={{display:'flex',alignItems:'center',gap:'8px',padding:'12px 30px',background:'#4CAF50',color:'white',border:'none',borderRadius:'6px',cursor:'pointer',fontSize:'15px',fontWeight:'500'}}>
            <FaSave /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
