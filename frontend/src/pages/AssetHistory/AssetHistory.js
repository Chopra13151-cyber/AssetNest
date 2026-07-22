import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

const TYPES = ['Laptop','Desktop','iPad','Server','Firewall','WAP','Switch','UPS','Pen Drive','Dongle','CCTV','Other'];

export default function AssetHistory() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [assetType, setAssetType] = useState('');
  const [page, setPage] = useState(1);
  const limit = 30;

  // Detail modal
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/history', { params: { search, asset_type: assetType, page, limit } });
      setAssets(res.data.data);
      setTotal(res.data.total);
    } finally { setLoading(false); }
  }, [search, assetType, page]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const openDetail = async (asset) => {
    setSelected(asset);
    setDetailLoading(true);
    try {
      const res = await api.get(`/assets/${asset.id}`);
      setDetail({ asset: res.data.data, history: res.data.history });
    } finally { setDetailLoading(false); }
  };

  const totalPages = Math.ceil(total / limit);

  // Format date nicely
  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Nil';

  return (
    <Layout title="Asset History" subtitle="Track the complete lifecycle of every asset">
      <div className="card">
        <div className="filters-row">
          <div className="search-bar" style={{ flex: 1 }}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8" strokeWidth="2"/><path d="M21 21l-4.35-4.35" strokeWidth="2"/></svg>
            <input placeholder="Search by serial number, make, model..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="filter-select" value={assetType} onChange={e => { setAssetType(e.target.value); setPage(1); }}>
            <option value="">All Types</option>
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          {(search || assetType) && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setAssetType(''); setPage(1); }}>Clear</button>
          )}
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : assets.length === 0 ? (
          <div className="empty-state">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth="1.5"/></svg>
            <h3>No history found</h3>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Asset No</th>
                  <th>Serial No</th>
                  <th>Category (Type)</th>
                  <th>Make / Model</th>
                  <th>Location</th>
                  <th>Current Status</th>
                  <th>Current User</th>
                  <th>Activities</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a, i) => (
                  <tr key={a.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{(page - 1) * limit + i + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>{a.asset_no || 'Nil'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{a.serial_number || 'Nil'}</td>
                    <td><span className="badge badge-neutral" style={{ fontSize: 11 }}>{a.asset_type}</span></td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{a.make} {a.model}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>{a.city || 'Nil'}</td>
                    <td>
                      <span className={`badge ${a.status === 'In Use' ? 'badge-success' : a.status === 'Faulty' ? 'badge-danger' : 'badge-neutral'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 13 }}>{a.current_employee || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                    <td>
                      <span className="badge badge-info">{a.history_count} activities</span>
                    </td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => openDetail(a)}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = page <= 3 ? i + 1 : page - 2 + i;
              if (p > totalPages) return null;
              return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>;
            })}
            <button className="page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</button>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => { setSelected(null); setDetail(null); }}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{selected.make} {selected.model}</h3>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                  {selected.asset_type} · Serial: {selected.serial_number || 'Nil'} · {selected.city || 'Nil'}
                </p>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => { setSelected(null); setDetail(null); }}>✕</button>
            </div>

            <div className="modal-body">
              {detailLoading ? (
                <div className="loading-center"><div className="spinner" /></div>
              ) : detail ? (
                <div>
                  {/* Import date bar */}
                  <div style={{ padding: '12px 16px', background: 'var(--primary)', borderRadius: 'var(--radius-sm)', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>📅 Added to system</span>
                    <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>{fmt(detail.asset.created_at)}</span>
                  </div>

                  {/* History timeline */}
                  {detail.history.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                      <p>No activity recorded for this asset yet.</p>
                      <p style={{ fontSize: 12, marginTop: 4 }}>
                        From: {fmt(detail.asset.created_at)} → To: {fmt(new Date())} (Today)
                      </p>
                      <p style={{ fontSize: 12, marginTop: 4 }}>
                        Current Status: <strong>{detail.asset.status}</strong>
                        {detail.asset.assigned_to_name ? ` — Assigned to ${detail.asset.assigned_to_name}` : ' — Unassigned (Spare)'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>COMPLETE ACTIVITY TIMELINE</h4>
                      <div className="timeline">
                        {[...detail.history].reverse().map((h, i) => (
                          <div key={i} className="timeline-item">
                            <div className="timeline-dot" style={{
                              background: h.action === 'Assigned' ? 'var(--success)' :
                                h.action === 'Returned' ? 'var(--info)' :
                                h.action === 'Created' ? 'var(--accent)' :
                                h.action === 'Disposed' ? 'var(--danger)' : '#6c5ce7'
                            }} />
                            <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', border: '1px solid var(--border)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                  <p style={{ fontWeight: 600, fontSize: 13, margin: 0 }}>
                                    {h.action}
                                    {h.to_emp && <span style={{ fontWeight: 400, color: 'var(--success)' }}> → {h.to_emp}</span>}
                                    {h.from_emp && !h.to_emp && h.action === 'Returned' && <span style={{ fontWeight: 400, color: 'var(--info)' }}> by {h.from_emp}</span>}
                                  </p>
                                  {h.from_status && h.to_status && (
                                    <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '3px 0 0' }}>
                                      {h.from_status} → {h.to_status}
                                    </p>
                                  )}
                                  {h.notes && <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '4px 0 0' }}>{h.notes}</p>}
                                </div>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: 10 }}>
                                  {fmt(h.performed_at)}
                                </span>
                              </div>
                              <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                                By: {h.performed_by_name || 'System (Import)'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Current state bar */}
                      <div style={{ marginTop: 12, padding: '12px 16px', background: 'var(--success-soft)', border: '1px solid var(--success)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--success)' }}>Current State (Today — {fmt(new Date())})</span>
                        <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                          {detail.asset.status} {detail.asset.assigned_to_name ? `— ${detail.asset.assigned_to_name}` : '— Unassigned'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setSelected(null); setDetail(null); }}>Close</button>
              <button className="btn btn-primary" onClick={() => navigate(`/assets/${selected.id}`)}>View Full Asset Page</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
