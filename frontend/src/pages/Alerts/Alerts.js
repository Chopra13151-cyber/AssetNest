import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

export default function Alerts() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState(null);
  const [loading, setLoading] = useState(true);

  // Leaving alert form
  const [form, setForm] = useState({ emp_name: '', emp_code: '', admin_email: '', leaving_date: '' });
  const [sending, setSending] = useState(false);
  const [alertResult, setAlertResult] = useState(null);
  const [alertError, setAlertError] = useState('');

  useEffect(() => {
    api.get('/alerts').then(res => setAlerts(res.data.data)).finally(() => setLoading(false));
  }, []);

  const handleSendAlert = async (e) => {
    e.preventDefault();
    setSending(true); setAlertResult(null); setAlertError('');
    try {
      const res = await api.post('/alerts/leaving', form);
      setAlertResult(res.data);
    } catch (err) {
      setAlertError(err.response?.data?.message || 'Failed to send alert. Check your email settings in .env');
    } finally { setSending(false); }
  };

  const WarrantySection = ({ title, items, color, icon }) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <h4 style={{ fontSize: 14, margin: 0 }}>{title}</h4>
        <span className="badge" style={{ background: `${color}20`, color }}>{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p style={{ color: 'var(--success)', fontSize: 13, fontWeight: 600, marginLeft: 28 }}>✅ All clear</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginLeft: 28 }}>
          {items.map(a => (
            <div key={a.id} onClick={() => navigate(`/assets/${a.id}`)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--surface-2)', border: `1px solid ${color}40`, borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{a.make} {a.model} <span style={{ fontWeight: 400, color: 'var(--text-secondary)', fontSize: 12 }}>({a.asset_type})</span></div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.city || 'Nil'} · Expires {new Date(a.warranty_expiry).toLocaleDateString('en-IN')}</div>
              </div>
              <span className="badge" style={{ background: `${color}20`, color }}>{a.days_left}d left</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (loading) return <Layout title="Alerts Center"><div className="loading-center"><div className="spinner" style={{ width: 36, height: 36 }} /></div></Layout>;

  return (
    <Layout title="Alerts Center" subtitle="Warranty alerts and employee exit notifications">
      <div className="grid-2" style={{ alignItems: 'start' }}>

        {/* LEFT SECTION — Warranty Alerts */}
        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            🔔 Warranty Alerts Center
          </h3>

          <WarrantySection
            title="Expiring in 30 Days — CRITICAL"
            items={alerts?.warranty30 || []}
            color="var(--danger)"
            icon="🔴"
          />

          <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

          <WarrantySection
            title="Expiring in 31–90 Days"
            items={alerts?.warranty90 || []}
            color="#BA7517"
            icon="🟡"
          />

          <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 18 }}>ℹ️</span>
              <h4 style={{ fontSize: 14, margin: 0 }}>Missing Serial Numbers</h4>
              <span className="badge badge-info">{alerts?.missingSerial?.length || 0}</span>
            </div>
            {(alerts?.missingSerial || []).length === 0 ? (
              <p style={{ color: 'var(--success)', fontSize: 13, fontWeight: 600, marginLeft: 28 }}>✅ All clear</p>
            ) : (
              <div style={{ maxHeight: 200, overflowY: 'auto', marginLeft: 28 }}>
                {alerts.missingSerial.map(a => (
                  <div key={a.id} onClick={() => navigate(`/assets/${a.id}`)}
                    style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--info-soft)', border: '1px solid var(--info)', borderRadius: 'var(--radius-sm)', marginBottom: 6, cursor: 'pointer' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{a.make} {a.model} ({a.asset_type})</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.city || 'Nil'}</div>
                    </div>
                    <span className="badge badge-info" style={{ fontSize: 10 }}>Update</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 18 }}>⚠️</span>
              <h4 style={{ fontSize: 14, margin: 0 }}>Faulty Devices Still In Use</h4>
              <span className="badge badge-danger">{alerts?.faultyInUse?.length || 0}</span>
            </div>
            {(alerts?.faultyInUse || []).length === 0 ? (
              <p style={{ color: 'var(--success)', fontSize: 13, fontWeight: 600, marginLeft: 28 }}>✅ All clear</p>
            ) : (
              <div style={{ marginLeft: 28 }}>
                {alerts.faultyInUse.map(a => (
                  <div key={a.id} onClick={() => navigate(`/assets/${a.id}`)}
                    style={{ padding: '8px 12px', background: 'var(--danger-soft)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-sm)', marginBottom: 6, cursor: 'pointer' }}>
                    <div style={{ fontWeight: 600, fontSize: 12 }}>{a.make} {a.model}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.city || 'Nil'}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SECTION — Employee Leaving Alert */}
        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
            🚨 Employee Exit Alert
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.6 }}>
            Enter the details of an employee who is leaving the company. The system will check their assigned assets and send an alert email to the IT Admin's mailbox as a reminder to collect all devices before the exit date.
          </p>

          <form onSubmit={handleSendAlert}>
            <div className="form-group">
              <label className="form-label">Employee Name *</label>
              <input
                className="form-input"
                placeholder="Enter employee full name"
                value={form.emp_name}
                onChange={e => setForm(f => ({ ...f, emp_name: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Employee Code</label>
              <input
                className="form-input"
                placeholder="e.g. SBI1234"
                value={form.emp_code}
                onChange={e => setForm(f => ({ ...f, emp_code: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Your (Admin) Email ID *</label>
              <input
                type="email"
                className="form-input"
                placeholder="your.email@gmail.com"
                value={form.admin_email}
                onChange={e => setForm(f => ({ ...f, admin_email: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Employee Leaving Date *</label>
              <input
                type="date"
                className="form-input"
                value={form.leaving_date}
                onChange={e => setForm(f => ({ ...f, leaving_date: e.target.value }))}
                required
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={sending} style={{ width: '100%', justifyContent: 'center' }}>
              {sending ? <><span className="spinner" style={{ width: 15, height: 15 }} /> Sending Alert...</> : '📧 Send Exit Alert Email'}
            </button>
          </form>

          {alertError && (
            <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--danger-soft)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-sm)', fontSize: 13, color: 'var(--danger)' }}>
              ❌ {alertError}
            </div>
          )}

          {alertResult && (
            <div style={{ marginTop: 16 }}>
              <div style={{ padding: '12px 16px', background: 'var(--success-soft)', border: '1px solid var(--success)', borderRadius: 'var(--radius-sm)', fontSize: 13, color: 'var(--success)', marginBottom: 12 }}>
                ✅ Alert email sent to {form.admin_email}
              </div>
              <div style={{ padding: '14px 16px', background: 'var(--warning-soft)', border: '1px solid var(--warning)', borderRadius: 'var(--radius-sm)' }}>
                <p style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
                  ⚠️ {alertResult.assets_count} asset(s) assigned to {form.emp_name}:
                </p>
                {alertResult.assets && alertResult.assets.map(a => (
                  <div key={a.id} onClick={() => navigate(`/assets/${a.id}`)}
                    style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: 'rgba(255,255,255,0.6)', borderRadius: 6, marginBottom: 4, cursor: 'pointer', fontSize: 12 }}>
                    <span><strong>{a.make} {a.model}</strong> ({a.asset_type})</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{a.city || 'Nil'}</span>
                  </div>
                ))}
                {alertResult.assets_count === 0 && (
                  <p style={{ fontSize: 13, color: 'var(--success)' }}>✅ No assets assigned — employee can exit freely</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
