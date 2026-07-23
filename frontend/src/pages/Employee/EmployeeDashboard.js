import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const statusBadge = { 'In Use': 'badge-success', 'Spare': 'badge-info', 'Faulty': 'badge-danger' };
const ISSUE_TYPES = ['Damaged', 'Not Working', 'Lost', 'Battery Issue', 'Screen Issue', 'Other'];

export default function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const [assets, setAssets] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [form, setForm] = useState({ issue_type: 'Damaged', description: '', image: null });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [assetsRes, ticketsRes] = await Promise.all([
        api.get('/my-assets'),
        api.get('/my-tokens')
      ]);
      setAssets(assetsRes.data.data);
      setTickets(ticketsRes.data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openConcernModal = (asset) => {
    setSelectedAsset(asset);
    setForm({ issue_type: 'Damaged', description: '', image: null });
    setShowModal(true);
    setSuccessMsg('');
  };

  const submitConcern = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('asset_id', selectedAsset.id);
      data.append('issue_type', form.issue_type);
      data.append('description', form.description);
      if (form.image) data.append('image', form.image);

      const res = await api.post('/tokens', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSuccessMsg(`✅ Ticket ${res.data.ticket_no} raised successfully! IT team has been notified.`);
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to raise ticket');
    } finally { setSubmitting(false); }
  };

  const ticketStatusColor = { Open: 'badge-warning', 'In Progress': 'badge-info', Resolved: 'badge-success', Rejected: 'badge-danger' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Header */}
      <header style={{ background: 'var(--primary)', padding: '18px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ color: '#fff', fontSize: 22 }}>Asset<span style={{ color: 'var(--accent)' }}>Nest</span></h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 2 }}>My Assets — Employee Portal</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{user?.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>{user?.email}</div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={logout} style={{ color: 'rgba(255,255,255,0.6)' }}>Logout</button>
        </div>
      </header>

      <div style={{ padding: '28px 32px', maxWidth: 1100, margin: '0 auto' }}>
        {successMsg && (
          <div style={{ background: 'var(--success-soft)', border: '1px solid var(--success)', color: 'var(--success)', padding: '14px 18px', borderRadius: 'var(--radius-sm)', marginBottom: 20, fontWeight: 600 }}>
            {successMsg}
          </div>
        )}

        <div className="card mb-24">
          <h3 style={{ fontSize: 16, marginBottom: 4 }}>My Assigned Assets</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18 }}>
            These are the devices currently assigned to you. If any asset is damaged or not working, click "Raise Concern" to notify the IT team.
          </p>

          {loading ? (
            <div className="loading-center"><div className="spinner" /></div>
          ) : assets.length === 0 ? (
            <div className="empty-state">
              <p>No assets are currently assigned to you.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {assets.map(a => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 18px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{a.make} {a.model}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {a.asset_type} · Asset No: {a.asset_no || 'Nil'} · Serial: {a.serial_number || 'Nil'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`badge ${statusBadge[a.status] || 'badge-neutral'}`}>{a.status}</span>
                    <button className="btn btn-primary btn-sm" onClick={() => openConcernModal(a)}>⚠️ Raise Concern</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 18 }}>My Raised Tickets</h3>
          {tickets.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>You haven't raised any concern tickets yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ticket No</th>
                    <th>Asset</th>
                    <th>Issue</th>
                    <th>Status</th>
                    <th>Admin Remarks</th>
                    <th>Photo</th>
                    <th>Raised On</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map(t => (
                    <tr key={t.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{t.ticket_no}</td>
                      <td style={{ fontSize: 13 }}>{t.make} {t.model}</td>
                      <td style={{ fontSize: 13 }}>{t.issue_type}</td>
                      <td><span className={`badge ${ticketStatusColor[t.status]}`}>{t.status}</span></td>
                      <td style={{ fontSize: 13, maxWidth: 220 }}>
                        {t.admin_remarks
                          ? t.admin_remarks
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {t.image_path
                          ? <a href={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${t.image_path}`} target="_blank" rel="noreferrer">View</a>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td style={{ fontSize: 12 }}>{new Date(t.created_at).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Raise Concern Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Raise a Concern</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={submitConcern}>
              <div className="modal-body">
                <div style={{ padding: '12px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', marginBottom: 18 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedAsset?.make} {selectedAsset?.model}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                    Asset No: {selectedAsset?.asset_no || 'Nil'} · Serial No: {selectedAsset?.serial_number || 'Nil'}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">What is the issue?</label>
                  <select className="form-select" value={form.issue_type} onChange={e => setForm(f => ({ ...f, issue_type: e.target.value }))}>
                    {ISSUE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Describe the problem</label>
                  <textarea
                    className="form-textarea"
                    placeholder="e.g. Screen has a crack on the top-left corner, laptop doesn't turn on, etc."
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    required
                    style={{ minHeight: 90 }}
                  />
                </div>
                <div className="form-group mb-0">
                  <label className="form-label">Attach a photo (optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => setForm(f => ({ ...f, image: e.target.files[0] }))}
                  />
                  {form.image && (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                      Selected: {form.image.name}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}