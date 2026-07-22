import React, { useState, useEffect, useRef } from 'react';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

export default function Admin() {
  const [tab, setTab] = useState('import');
  const [users, setUsers] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState('');
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'it_staff', department: 'IT' });
  const [creating, setCreating] = useState(false);
  const [userMsg, setUserMsg] = useState('');
  const fileRef = useRef();

  useEffect(() => {
    if (tab === 'users') {
      api.get('/auth/users').then(res => setUsers(res.data.data));
    }
  }, [tab]);

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true); setImportResult(null); setImportError('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post('/import/excel', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setImportResult(res.data.results);
    } catch (err) {
      setImportError(err.response?.data?.message || 'Import failed');
    } finally { setImporting(false); }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true); setUserMsg('');
    try {
      await api.post('/auth/users', newUser);
      setUserMsg('✅ User created successfully');
      setNewUser({ name: '', email: '', password: '', role: 'it_staff', department: 'IT' });
      api.get('/auth/users').then(res => setUsers(res.data.data));
    } catch (err) {
      setUserMsg('❌ ' + (err.response?.data?.message || 'Failed'));
    } finally { setCreating(false); }
  };

  const toggleUser = async (id) => {
    await api.patch(`/auth/users/${id}/toggle`);
    api.get('/auth/users').then(res => setUsers(res.data.data));
  };

  return (
    <Layout title="Admin Settings" subtitle="Import data and manage user access">
      <div className="tabs">
        <button className={`tab ${tab === 'import' ? 'active' : ''}`} onClick={() => setTab('import')}>📥 Import Excel</button>
        <button className={`tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>👥 User Management</button>
      </div>

      {tab === 'import' && (
        <div>
          <div className="card mb-16">
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Import SBSI Asset Excel File</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.7 }}>
              Upload the existing SBSI Excel file (Assets_List.xlsx) to import all asset data into AssetNest. The system will automatically read all sheets (Laptops, iPads, Servers, etc.) and populate the database. Existing records will not be duplicated.
            </p>

            <div
              style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius)', padding: '40px 20px', textAlign: 'center', cursor: 'pointer', transition: 'all .2s' }}
              onClick={() => fileRef.current?.click()}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-soft)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ fontSize: 36, marginBottom: 10 }}>📊</div>
              <p style={{ fontWeight: 600, marginBottom: 4 }}>Click to upload Excel file</p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>.xlsx or .xls · Max 10MB</p>
              <input type="file" ref={fileRef} accept=".xlsx,.xls" style={{ display: 'none' }} onChange={handleImport} />
            </div>

            {importing && (
              <div style={{ textAlign: 'center', padding: '20px', marginTop: 16 }}>
                <div className="spinner" style={{ width: 32, height: 32, margin: '0 auto 12px' }} />
                <p style={{ fontSize: 14, fontWeight: 600 }}>Importing data from all sheets...</p>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>This may take a moment for large files</p>
              </div>
            )}

            {importError && (
              <div style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '14px 16px', borderRadius: 'var(--radius-sm)', marginTop: 16, fontSize: 13 }}>
                ❌ {importError}
              </div>
            )}

            {importResult && (
              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
                  {[['Total Rows', importResult.total, '#6c5ce7'], ['Successfully Imported', importResult.success, 'var(--success)'], ['Failed / Skipped', importResult.failed, 'var(--warning)']].map(([label, val, color]) => (
                    <div key={label} style={{ padding: '16px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', textAlign: 'center', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 28, fontFamily: 'Syne,sans-serif', fontWeight: 800, color }}>{val}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
                    </div>
                  ))}
                </div>
                {importResult.errors?.length > 0 && (
                  <div style={{ marginTop: 12, padding: '12px 14px', background: 'var(--warning-soft)', borderRadius: 'var(--radius-sm)', fontSize: 12 }}>
                    <strong>Errors:</strong>
                    {importResult.errors.slice(0, 5).map((e, i) => <div key={i} style={{ marginTop: 4 }}>• {e}</div>)}
                    {importResult.errors.length > 5 && <div style={{ marginTop: 4 }}>...and {importResult.errors.length - 5} more</div>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Add New User</h3>
            <form onSubmit={handleCreateUser}>
              {[['Name','name','text','Full name'],['Email','email','email','user@sbsi.com'],['Password','password','password','Min 6 characters']].map(([label, key, type, ph]) => (
                <div key={key} className="form-group">
                  <label className="form-label">{label}</label>
                  <input type={type} className="form-input" placeholder={ph} value={newUser[key]} onChange={e => setNewUser(u => ({ ...u, [key]: e.target.value }))} required />
                </div>
              ))}
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={newUser.role} onChange={e => setNewUser(u => ({ ...u, role: e.target.value }))}>
                    <option value="it_staff">IT Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select className="form-select" value={newUser.department} onChange={e => setNewUser(u => ({ ...u, department: e.target.value }))}>
                    {['IT','SAS','Logistics','Marketing','HR','Finance','Operations'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              {userMsg && <div style={{ fontSize: 13, marginBottom: 12, color: userMsg.startsWith('✅') ? 'var(--success)' : 'var(--danger)' }}>{userMsg}</div>}
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? 'Creating...' : 'Create User'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>All Users</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {users.map(u => (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: u.role === 'admin' ? 'var(--accent)' : 'var(--info)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>{u.name[0]}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{u.email} · {u.role.replace('_',' ')}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`badge ${u.is_active ? 'badge-success' : 'badge-neutral'}`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => toggleUser(u.id)} style={{ fontSize: 11 }}>Toggle</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
