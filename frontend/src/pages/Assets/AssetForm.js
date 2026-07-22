import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';
import useBranches from '../../hooks/useBranches';

const TYPES = ['Laptop','Desktop','iPad','Server','Firewall','WAP','Switch','UPS','Pen Drive','Dongle','CCTV','Printer','Other'];
const DEPARTMENTS = ['IT','SAS','Logistics','Marketing','HR','Finance','Operations','Management','Other'];

export default function AssetForm() {
  const { branches: CITIES } = useBranches();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    asset_type: 'Laptop', make: '', model: '', serial_number: '', asset_tag: '',
    processor: '', ram: '', storage: '', os: '', screen_size: '', color: '',
    classification: 'Internal Use Only', status: 'Spare',
    city: '', department: '', location_details: '',
    purchase_date: '', warranty_expiry: '', amc_expiry: '',
    vendor: '', price: '', notes: ''
  });

  useEffect(() => {
    if (isEdit) {
      setLoading(true);
      api.get(`/assets/${id}`).then(res => setForm(prev => ({ ...prev, ...res.data.data }))).finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      if (isEdit) {
        await api.put(`/assets/${id}`, form);
      } else {
        const res = await api.post('/assets', form);
        navigate(`/assets/${res.data.id}`);
        return;
      }
      navigate(`/assets/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  if (loading) return <Layout title={isEdit ? 'Edit Asset' : 'Add Asset'}><div className="loading-center"><div className="spinner" /></div></Layout>;

  return (
    <Layout title={isEdit ? 'Edit Asset' : 'Add New Asset'} subtitle={isEdit ? 'Update asset information' : 'Register a new asset into AssetNest'}>
      <form onSubmit={handleSubmit}>
        <div className="card mb-16">
          <h3 style={{ fontSize: 15, marginBottom: 20 }}>Basic Information</h3>
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Asset Type *</label>
              <select className="form-select" value={form.asset_type} onChange={e => set('asset_type', e.target.value)} required>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Make / Brand *</label>
              <input className="form-input" value={form.make} onChange={e => set('make', e.target.value)} placeholder="Dell, HP, Apple..." required />
            </div>
            <div className="form-group">
              <label className="form-label">Model</label>
              <input className="form-input" value={form.model} onChange={e => set('model', e.target.value)} placeholder="Latitude 5420..." />
            </div>
            <div className="form-group">
              <label className="form-label">Serial Number</label>
              <input className="form-input" value={form.serial_number} onChange={e => set('serial_number', e.target.value)} placeholder="SN/XXXX..." />
            </div>
            <div className="form-group">
              <label className="form-label">Asset Tag</label>
              <input className="form-input" value={form.asset_tag} onChange={e => set('asset_tag', e.target.value)} placeholder="SBSI-LT-001" />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status} onChange={e => set('status', e.target.value)}>
                {['In Use','Spare','Faulty','Disposed','Lost'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="card mb-16">
          <h3 style={{ fontSize: 15, marginBottom: 20 }}>Specifications</h3>
          <div className="form-grid-3">
            {[['Processor','processor','Core i5, Ryzen 5...'],['RAM','ram','8GB, 16GB...'],['Storage','storage','256GB SSD...'],['OS','os','Windows 11 Pro...'],['Screen Size','screen_size','14 inch...'],['Color','color','Black, Silver...']].map(([label, key, ph]) => (
              <div key={key} className="form-group">
                <label className="form-label">{label}</label>
                <input className="form-input" value={form[key]} onChange={e => set(key, e.target.value)} placeholder={ph} />
              </div>
            ))}
          </div>
        </div>

        <div className="card mb-16">
          <h3 style={{ fontSize: 15, marginBottom: 20 }}>Location & Classification</h3>
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">City</label>
              <select className="form-select" value={form.city} onChange={e => set('city', e.target.value)}>
                <option value="">Select city...</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-select" value={form.department} onChange={e => set('department', e.target.value)}>
                <option value="">Select dept...</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Classification</label>
              <select className="form-select" value={form.classification} onChange={e => set('classification', e.target.value)}>
                {['Top Secret','Confidential','Internal Use Only','Public'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: 'span 3' }}>
              <label className="form-label">Location Details</label>
              <input className="form-input" value={form.location_details} onChange={e => set('location_details', e.target.value)} placeholder="Floor 2, Desk 14, Noida HO..." />
            </div>
          </div>
        </div>

        <div className="card mb-16">
          <h3 style={{ fontSize: 15, marginBottom: 20 }}>Warranty & Purchase</h3>
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Purchase Date</label>
              <input type="date" className="form-input" value={form.purchase_date?.split('T')[0] || ''} onChange={e => set('purchase_date', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Warranty Expiry</label>
              <input type="date" className="form-input" value={form.warranty_expiry?.split('T')[0] || ''} onChange={e => set('warranty_expiry', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">AMC Expiry</label>
              <input type="date" className="form-input" value={form.amc_expiry?.split('T')[0] || ''} onChange={e => set('amc_expiry', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Vendor</label>
              <input className="form-input" value={form.vendor} onChange={e => set('vendor', e.target.value)} placeholder="Vendor name..." />
            </div>
            <div className="form-group">
              <label className="form-label">Purchase Price (₹)</label>
              <input type="number" className="form-input" value={form.price} onChange={e => set('price', e.target.value)} placeholder="45000" />
            </div>
          </div>
        </div>

        <div className="card mb-24">
          <div className="form-group mb-0">
            <label className="form-label">Notes</label>
            <textarea className="form-textarea" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Any additional notes about this asset..." />
          </div>
        </div>

        {error && <div style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: 13 }}>{error}</div>}

        <div style={{ display: 'flex', gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <><span className="spinner" style={{ width: 15, height: 15 }} /> Saving...</> : isEdit ? 'Save Changes' : 'Create Asset'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </Layout>
  );
}
