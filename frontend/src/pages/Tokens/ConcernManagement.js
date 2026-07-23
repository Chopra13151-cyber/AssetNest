import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Rejected'];
const statusColor = { Open: 'badge-warning', 'In Progress': 'badge-info', Resolved: 'badge-success', Rejected: 'badge-danger' };

export default function ConcernManagement() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // detail/update modal
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/tokens', { params: { search, status: statusFilter } });
      setTickets(res.data.data);
      setCounts(res.data.counts);
    } finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const openTicket = (t) => {
    setSelected(t);
    setNewStatus(t.status);
    setRemarks(t.admin_remarks || '');
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      await api.patch(`/tokens/${selected.id}`, { status: newStatus, admin_remarks: remarks });
      setSelected(null);
      fetchTickets();
    } catch (err) {
      alert('Failed to update ticket');
    } finally { setSaving(false); }
  };

  return (
    <Layout title="Concern Management" subtitle="Asset concern tickets raised by employees">
      {/* Stat cards */}
      <div className="grid-4 mb-24">
        {[
          { label: 'Total Tickets', value: counts.total || 0, color: 'var(--accent)' },
          { label: 'Open', value: counts.open_count || 0, color: 'var(--warning)' },
          { label: 'In Progress', value: counts.in_progress_count || 0, color: 'var(--info)' },
          { label: 'Resolved', value: counts.resolved_count || 0, color: 'var(--success)' },
        ].map(c => (
          <div key={c.label} className="card" style={{ textAlign: 'center', padding: '18px' }}>
            <div style={{ fontSize: 26, fontFamily: 'DM Sans,sans-serif', fontWeight: 700, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="filters-row">
          <div className="search-bar" style={{ flex: 1 }}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8" strokeWidth="2"/><path d="M21 21l-4.35-4.35" strokeWidth="2"/></svg>
            <input placeholder="Search by ticket no, employee, serial no..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <p>No concern tickets found.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket No</th>
                  <th>Employee</th>
                  <th>Asset</th>
                  <th>Issue Type</th>
                  <th>Status</th>
                  <th>Photo</th>
                  <th>Raised On</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => (
                  <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => openTicket(t)}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--accent)' }}>{t.ticket_no}</td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{t.employee_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{t.department || 'Nil'}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>
                      {t.make} {t.model}
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.asset_no || 'Nil'}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>{t.issue_type}</td>
                    <td><span className={`badge ${statusColor[t.status]}`}>{t.status}</span></td>
                    <td style={{ fontSize: 12 }} onClick={e => e.stopPropagation()}>
                      {t.image_path
                        ? <a href={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${t.image_path}`} target="_blank" rel="noreferrer">View</a>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td style={{ fontSize: 12 }}>{new Date(t.created_at).toLocaleDateString('en-IN')}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => openTicket(t)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ticket detail / update modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selected.ticket_no}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid-2 mb-16">
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 3 }}>Employee</div>
                  <div style={{ fontSize: 14 }}>{selected.employee_name} ({selected.emp_code || 'Nil'})</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 3 }}>Department</div>
                  <div style={{ fontSize: 14 }}>{selected.department || 'Nil'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 3 }}>Asset</div>
                  <div style={{ fontSize: 14 }}>{selected.make} {selected.model}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 3 }}>Serial No / Asset No</div>
                  <div style={{ fontSize: 14 }}>{selected.serial_number || 'Nil'} / {selected.asset_no || 'Nil'}</div>
                </div>
              </div>

              <div style={{ padding: '12px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 6 }}>Issue Reported: {selected.issue_type}</div>
                <p style={{ fontSize: 13.5 }}>{selected.description}</p>
              </div>

              {selected.image_path && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 6 }}>
                    Photo Attached
                  </div>
                  <a href={`http://localhost:5000${selected.image_path}`} target="_blank" rel="noreferrer">
                    <img
                      src={`http://localhost:5000${selected.image_path}`}
                      alt="Concern evidence"
                      style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                    />
                  </a>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Update Status</label>
                <select className="form-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group mb-0">
                <label className="form-label">Admin Remarks</label>
                <textarea
                  className="form-textarea"
                  placeholder="e.g. Replacement laptop issued, repair scheduled..."
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  style={{ minHeight: 70 }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => navigate(`/assets/${selected.asset_id}`)}>View Asset</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Update Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}