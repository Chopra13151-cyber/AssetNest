import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

export default function Handover() {
  const location = useLocation();
  const [tab, setTab] = useState('assign');
  const [assetSearch, setAssetSearch] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (location.state?.assetId) {
      api.get(`/assets/${location.state.assetId}`).then(res => {
        setSelectedAsset(res.data.data);
        if (res.data.data.assigned_to) setTab('return');
      });
    }
  }, [location.state]);

  const searchAssets = async () => {
    if (!assetSearch.trim()) return;
    const res = await api.get('/assets', { params: { search: assetSearch, limit: 5, status: tab === 'assign' ? 'Spare' : 'In Use' } });
    setAssets(res.data.data);
  };

  const searchEmployees = async () => {
    if (!empSearch.trim()) return;
    const res = await api.get('/employees', { params: { search: empSearch } });
    setEmployees(res.data.data);
  };

  const handleAssign = async () => {
    if (!selectedAsset || !selectedEmp) return setError('Select both asset and employee');
    setSaving(true); setError(''); setSuccess('');
    try {
      await api.post(`/assets/${selectedAsset.id}/assign`, { employee_id: selectedEmp.id, notes });
      setSuccess(`✅ ${selectedAsset.make} ${selectedAsset.model} assigned to ${selectedEmp.name} successfully!`);
      setSelectedAsset(null); setSelectedEmp(null); setNotes(''); setAssets([]); setEmployees([]);
    } catch (err) { setError(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleReturn = async () => {
    if (!selectedAsset) return setError('Select an asset to return');
    setSaving(true); setError(''); setSuccess('');
    try {
      await api.post(`/assets/${selectedAsset.id}/return`, { notes });
      setSuccess(`✅ ${selectedAsset.make} ${selectedAsset.model} returned successfully and marked as Spare!`);
      setSelectedAsset(null); setNotes(''); setAssets([]);
    } catch (err) { setError(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <Layout title="Check-in / Check-out" subtitle="Assign or return assets with digital record">
      <div className="tabs">
        <button className={`tab ${tab === 'assign' ? 'active' : ''}`} onClick={() => { setTab('assign'); setSuccess(''); setError(''); setSelectedAsset(null); setSelectedEmp(null); }}>
          📤 Assign Asset
        </button>
        <button className={`tab ${tab === 'return' ? 'active' : ''}`} onClick={() => { setTab('return'); setSuccess(''); setError(''); setSelectedAsset(null); }}>
          📥 Return Asset
        </button>
      </div>

      {success && <div style={{ background: 'var(--success-soft)', border: '1px solid var(--success)', color: 'var(--success)', padding: '14px 18px', borderRadius: 'var(--radius-sm)', marginBottom: 20, fontSize: 14, fontWeight: 600 }}>{success}</div>}
      {error && <div style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', marginBottom: 20, fontSize: 13 }}>{error}</div>}

      <div className="grid-2">
        {/* Step 1 - Select Asset */}
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>Step 1 — Select Asset</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <div className="search-bar" style={{ flex: 1 }}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8" strokeWidth="2"/><path d="M21 21l-4.35-4.35" strokeWidth="2"/></svg>
              <input placeholder="Search by serial, make, model..." value={assetSearch} onChange={e => setAssetSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchAssets()} />
            </div>
            <button className="btn btn-secondary btn-sm" onClick={searchAssets}>Search</button>
          </div>

          {assets.map(a => (
            <div key={a.id} onClick={() => { setSelectedAsset(a); setAssets([]); }}
              style={{ padding: '12px', border: `2px solid ${selectedAsset?.id === a.id ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', cursor: 'pointer', marginBottom: 8, background: selectedAsset?.id === a.id ? 'var(--accent-soft)' : 'var(--surface-2)' }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{a.make} {a.model}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.asset_type} · {a.serial_number || 'No serial'} · {a.city}</div>
            </div>
          ))}

          {selectedAsset && (
            <div style={{ padding: 14, background: 'var(--accent-soft)', border: '2px solid var(--accent)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Selected: {selectedAsset.make} {selectedAsset.model}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                {selectedAsset.asset_type} · {selectedAsset.serial_number} · {selectedAsset.city}
                {selectedAsset.assigned_to_name && ` · Currently: ${selectedAsset.assigned_to_name}`}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedAsset(null)} style={{ marginTop: 8, padding: '4px 10px', fontSize: 11 }}>✕ Clear</button>
            </div>
          )}
        </div>

        {/* Step 2 - Select Employee (assign only) */}
        {tab === 'assign' && (
          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Step 2 — Select Employee</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <div className="search-bar" style={{ flex: 1 }}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" strokeWidth="2"/><circle cx="12" cy="7" r="4" strokeWidth="2"/></svg>
                <input placeholder="Search by name, emp code..." value={empSearch} onChange={e => setEmpSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchEmployees()} />
              </div>
              <button className="btn btn-secondary btn-sm" onClick={searchEmployees}>Search</button>
            </div>

            {employees.map(e => (
              <div key={e.id} onClick={() => { setSelectedEmp(e); setEmployees([]); }}
                style={{ padding: '12px', border: `2px solid ${selectedEmp?.id === e.id ? 'var(--success)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', cursor: 'pointer', marginBottom: 8, background: selectedEmp?.id === e.id ? 'var(--success-soft)' : 'var(--surface-2)' }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{e.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{e.department} · {e.emp_code} · {e.city} · {e.asset_count} assets</div>
              </div>
            ))}

            {selectedEmp && (
              <div style={{ padding: 14, background: 'var(--success-soft)', border: '2px solid var(--success)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Selected: {selectedEmp.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>{selectedEmp.department} · {selectedEmp.emp_code}</div>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelectedEmp(null)} style={{ marginTop: 8, padding: '4px 10px', fontSize: 11 }}>✕ Clear</button>
              </div>
            )}
          </div>
        )}

        {tab === 'return' && (
          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Step 2 — Confirm Return</h3>
            {selectedAsset?.assigned_to_name ? (
              <div style={{ padding: 16, background: 'var(--warning-soft)', border: '1px solid var(--warning)', borderRadius: 'var(--radius-sm)', marginBottom: 16 }}>
                <p style={{ fontWeight: 600 }}>Returning from: {selectedAsset.assigned_to_name}</p>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>Asset will be marked as Spare after return</p>
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Select an In-Use asset on the left to return it</p>
            )}
          </div>
        )}
      </div>

      {/* Notes + Confirm */}
      <div className="card" style={{ marginTop: 20 }}>
        <h3 style={{ fontSize: 15, marginBottom: 14 }}>Step {tab === 'assign' ? 3 : 2} — Notes & Confirm</h3>
        <div className="form-group">
          <label className="form-label">Notes (optional)</label>
          <textarea className="form-textarea" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Condition of device, reason for assignment..." style={{ minHeight: 60 }} />
        </div>
        <button
          className={`btn ${tab === 'assign' ? 'btn-primary' : 'btn-success'}`}
          onClick={tab === 'assign' ? handleAssign : handleReturn}
          disabled={saving || !selectedAsset || (tab === 'assign' && !selectedEmp)}
          style={{ minWidth: 180 }}
        >
          {saving ? <><span className="spinner" style={{ width: 15, height: 15 }} /> Processing...</> :
            tab === 'assign' ? '📤 Confirm Assignment' : '📥 Confirm Return'}
        </button>
      </div>
    </Layout>
  );
}
