import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';
import useBranches from '../../hooks/useBranches';

const statusBadge = { 'In Use': 'badge-success', 'Spare': 'badge-info', 'Faulty': 'badge-danger', 'Disposed': 'badge-neutral', 'Lost': 'badge-danger' };
const TYPES = ['Laptop','Desktop','iPad','Server','Firewall','WAP','Switch','UPS','Pen Drive','Dongle','CCTV','Printer','Other'];

export default function Assets() {
  const navigate = useNavigate();
  const { branches: CITIES, refetchBranches } = useBranches();
  const [assets, setAssets] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ type: '', status: '', city: '' });
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [newBranch, setNewBranch] = useState('');
  const [addingBranch, setAddingBranch] = useState(false);
  const limit = 20;

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit, search, ...filters };
      const res = await api.get('/assets', { params });
      setAssets(res.data.data);
      setTotal(res.data.total);
    } finally { setLoading(false); }
  }, [page, search, filters]);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  const totalPages = Math.ceil(total / limit);

  const handleAddBranch = async (e) => {
    e.preventDefault();
    setAddingBranch(true);
    try {
      await api.post('/branches', { city_name: newBranch });
      setNewBranch('');
      setShowBranchModal(false);
      refetchBranches();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add branch');
    } finally { setAddingBranch(false); }
  };

  return (
    <Layout
      title="All Assets"
      subtitle={`${total} total assets across SBSI`}
      actions={
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => setShowBranchModal(true)}>+ Add Branch</button>
          <button className="btn btn-primary" onClick={() => navigate('/assets/new')}>+ Add Asset</button>
        </div>
      }
    >
      <div className="card">
        <div className="filters-row">
          <div className="search-bar" style={{ flex: 1, minWidth: 220 }}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8" strokeWidth="2"/><path d="M21 21l-4.35-4.35" strokeWidth="2"/></svg>
            <input placeholder="Search by asset no, serial, make, model, employee..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="filter-select" value={filters.type} onChange={e => { setFilters(f => ({ ...f, type: e.target.value })); setPage(1); }}>
            <option value="">All Types</option>
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="filter-select" value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}>
            <option value="">All Status</option>
            {['In Use','Spare','Faulty','Disposed','Lost'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.city} onChange={e => { setFilters(f => ({ ...f, city: e.target.value })); setPage(1); }}>
            <option value="">All Cities</option>
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {(search || filters.type || filters.status || filters.city) && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilters({ type:'', status:'', city:'' }); setPage(1); }}>Clear</button>
          )}
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : assets.length === 0 ? (
          <div className="empty-state">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect x="2" y="4" width="20" height="14" rx="2" strokeWidth="1.5"/></svg>
            <h3>No assets found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Asset No</th>
                  <th>Type</th>
                  <th>Make / Model</th>
                  <th>Serial No</th>
                  <th>Status</th>
                  <th>City</th>
                  <th>Assigned To</th>
                  <th>Warranty</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a, i) => (
                  <tr key={a.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/assets/${a.id}`)}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{(page - 1) * limit + i + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
                      {a.asset_no || 'Nil'}
                    </td>
                    <td><span className="badge badge-neutral" style={{ fontSize: 11 }}>{a.asset_type}</span></td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{a.make} {a.model}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: a.serial_number ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {a.serial_number || 'Nil'}
                    </td>
                    <td><span className={`badge ${statusBadge[a.status] || 'badge-neutral'}`}>{a.status}</span></td>
                    <td style={{ fontSize: 13 }}>{a.city || 'Nil'}</td>
                    <td style={{ fontSize: 13 }}>{a.assigned_to_name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                    <td style={{ fontSize: 12 }}>
                      {a.warranty_expiry ? (
                        <span style={{ color: new Date(a.warranty_expiry) < new Date() ? 'var(--danger)' : 'var(--success)' }}>
                          {new Date(a.warranty_expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                        </span>
                      ) : 'Nil'}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/assets/${a.id}`)}>View</button>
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

      {showBranchModal && (
        <div className="modal-overlay" onClick={() => setShowBranchModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add New Branch</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowBranchModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddBranch}>
              <div className="modal-body">
                <div className="form-group mb-0">
                  <label className="form-label">Branch / City Name</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Indore"
                    value={newBranch}
                    onChange={e => setNewBranch(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBranchModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={addingBranch}>
                  {addingBranch ? 'Adding...' : 'Add Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}