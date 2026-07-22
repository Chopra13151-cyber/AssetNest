import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

const statusBadge = { 'In Use': 'badge-success', 'Spare': 'badge-info', 'Faulty': 'badge-danger' };

export default function EmployeeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/employees/${id}`).then(res => {
      setEmployee(res.data.data);
      setAssets(res.data.assets || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Layout title="Employee Detail"><div className="loading-center"><div className="spinner" style={{ width: 36, height: 36 }} /></div></Layout>;
  if (!employee) return <Layout title="Employee Detail"><div className="empty-state"><h3>Employee not found</h3></div></Layout>;

  return (
    <Layout
      title={employee.name}
      subtitle="Employee Profile"
      actions={
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/employees')}>← Back to Employees</button>
      }
    >
      <div className="grid-2">
        {/* Left - Employee Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700, flexShrink: 0 }}>
                {employee.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <h2 style={{ fontSize: 20, margin: 0 }}>{employee.name}</h2>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{employee.designation || 'Nil'}</div>
                <span className={`badge ${employee.is_active ? 'badge-success' : 'badge-danger'}`} style={{ marginTop: 6 }}>
                  {employee.is_active ? 'Active' : 'Exited'}
                </span>
              </div>
            </div>

            <div className="form-grid-2">
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Employee Code</div>
                <div style={{ fontSize: 14, fontFamily: 'monospace' }}>{employee.emp_code || 'Nil'}</div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Department</div>
                <div style={{ fontSize: 14 }}>{employee.department || 'Nil'}</div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>City / Location</div>
                <div style={{ fontSize: 14 }}>{employee.city || 'Nil'}</div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Email</div>
                <div style={{ fontSize: 13, color: 'var(--info)' }}>{employee.email || 'Nil'}</div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Join Date</div>
                <div style={{ fontSize: 14 }}>{employee.join_date ? new Date(employee.join_date).toLocaleDateString('en-IN') : 'Nil'}</div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Exit Date</div>
                <div style={{ fontSize: 14, color: employee.exit_date ? 'var(--danger)' : 'inherit' }}>{employee.exit_date ? new Date(employee.exit_date).toLocaleDateString('en-IN') : 'Nil'}</div>
              </div>
            </div>
          </div>

          {/* Summary card */}
          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Asset Summary</h3>
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ flex: 1, textAlign: 'center', padding: '14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: 28, fontFamily: 'Syne, sans-serif', fontWeight: 800, color: 'var(--accent)' }}>{assets.length}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>Total Assets</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', padding: '14px', background: 'var(--success-soft)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: 28, fontFamily: 'Syne, sans-serif', fontWeight: 800, color: 'var(--success)' }}>{assets.filter(a => a.status === 'In Use').length}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>In Use</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right - Assets owned */}
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>
            Assets Assigned to {employee.name}
            <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 400, color: 'var(--text-secondary)' }}>({assets.length} total)</span>
          </h3>

          {assets.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>📦</div>
              <p>No assets currently assigned to this employee</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {assets.map(asset => (
                <div
                  key={asset.id}
                  onClick={() => navigate(`/assets/${asset.id}`)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', cursor: 'pointer', transition: 'all .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-soft)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface-2)'; }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{asset.make} {asset.model}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {asset.asset_type} · {asset.serial_number || 'No Serial'} · {asset.city || 'Nil'}
                    </div>
                    {asset.warranty_expiry && (
                      <div style={{ fontSize: 11, color: new Date(asset.warranty_expiry) < new Date() ? 'var(--danger)' : 'var(--success)', marginTop: 2 }}>
                        Warranty: {new Date(asset.warranty_expiry).toLocaleDateString('en-IN')}
                        {new Date(asset.warranty_expiry) < new Date() ? ' (Expired)' : ''}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`badge ${statusBadge[asset.status] || 'badge-neutral'}`}>{asset.status}</span>
                    <span style={{ fontSize: 16, color: 'var(--text-muted)' }}>›</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
