import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';
import useBranches from '../../hooks/useBranches';

const DEPARTMENTS = ['IT','SAS','Logistics','Marketing','HR','Finance','Operations','Management','Sales','Service','Accounts','Product Planning','Other'];

export default function Employees() {
  const { branches: CITIES } = useBranches();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ department: '', city: '', is_active: '' });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ emp_code: '', name: '', email: '', department: '', city: '', designation: '' });
  const [saving, setSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/employees', { params: { search, ...filters } });
      setEmployees(res.data.data);
    } finally { setLoading(false); }
  }, [search, filters]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/employees', form);
      setShowModal(false);
      setForm({ emp_code: '', name: '', email: '', department: '', city: '', designation: '' });
      fetchEmployees();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create employee');
    } finally { setSaving(false); }
  };

  return (
    <Layout
      title="Employees"
      subtitle={`${employees.length} employees in system`}
      actions={<button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Employee</button>}
    >
      <div className="card">
        <div className="filters-row">
          <div className="search-bar" style={{ flex: 1, minWidth: 220 }}>
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="8" strokeWidth="2"/><path d="M21 21l-4.35-4.35" strokeWidth="2"/></svg>
            <input placeholder="Search by name, emp code, email..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={filters.department} onChange={e => setFilters(f => ({ ...f, department: e.target.value }))}>
            <option value="">All Departments</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="filter-select" value={filters.city} onChange={e => setFilters(f => ({ ...f, city: e.target.value }))}>
            <option value="">All Cities</option>
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="filter-select" value={filters.is_active} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value }))}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Exited</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : employees.length === 0 ? (
          <div className="empty-state">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" strokeWidth="2"/><circle cx="9" cy="7" r="4" strokeWidth="2"/></svg>
            <h3>No employees found</h3>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Email</th>
                  <th>Emp Code</th>
                  <th>Department</th>
                  <th>City</th>
                  <th>Designation</th>
                  <th>Assets</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {employees.map(emp => (
                  <tr key={emp.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: emp.is_active ? 'var(--accent-soft)' : 'var(--surface-2)', border: `1px solid ${emp.is_active ? 'var(--accent)' : 'var(--border)'}`, color: emp.is_active ? 'var(--accent)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                          {emp.name?.[0]?.toUpperCase()}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{emp.name}</div>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--info)' }}>{emp.email || <span style={{ color: 'var(--text-muted)' }}>Nil</span>}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{emp.emp_code || 'Nil'}</td>
                    <td style={{ fontSize: 13 }}>{emp.department || 'Nil'}</td>
                    <td style={{ fontSize: 13 }}>{emp.city || 'Nil'}</td>
                    <td style={{ fontSize: 13 }}>{emp.designation || 'Nil'}</td>
                    <td>
                      <span className={`badge ${emp.asset_count > 0 ? 'badge-info' : 'badge-neutral'}`}>
                        {emp.asset_count} asset{emp.asset_count !== 1 ? 's' : ''}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${emp.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {emp.is_active ? 'Active' : 'Exited'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => navigate(`/employees/${emp.id}`)}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Employee Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add New Employee</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Rahul Sharma" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employee Code</label>
                    <input className="form-input" value={form.emp_code} onChange={e => setForm(f => ({ ...f, emp_code: e.target.value }))} placeholder="SBI001" />
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="rahul@sharp-oa.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Designation</label>
                    <input className="form-input" value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} placeholder="Sales Executive" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select className="form-select" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                      <option value="">Select...</option>
                      {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <select className="form-select" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))}>
                      <option value="">Select...</option>
                      {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
