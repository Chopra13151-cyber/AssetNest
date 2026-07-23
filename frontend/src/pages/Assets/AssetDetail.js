import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';
import { QRCodeSVG } from 'qrcode.react';

const statusBadge = { 'In Use': 'badge-success', 'Spare': 'badge-info', 'Faulty': 'badge-danger', 'Disposed': 'badge-neutral', 'Lost': 'badge-danger' };

const Field = ({ label, value }) => (
  <div style={{ marginBottom: 14 }}>
    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>{label}</div>
    <div style={{ fontSize: 14, color: value ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{value || 'Nil'}</div>
  </div>
);

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asset, setAsset] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/assets/${id}`).then(res => {
      setAsset(res.data.data);
      setHistory(res.data.history);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Layout title="Asset Detail"><div className="loading-center"><div className="spinner" style={{ width: 36, height: 36 }} /></div></Layout>;
  if (!asset) return <Layout title="Asset Detail"><div className="empty-state"><h3>Asset not found</h3></div></Layout>;

  const warrantyExpired = asset.warranty_expiry && new Date(asset.warranty_expiry) < new Date();

  return (
    <Layout
      title={`${asset.make || ''} ${asset.model || ''}`}
      subtitle={asset.asset_type}
      actions={
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/assets/${id}/edit`)}>Edit</button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/handover', { state: { assetId: id } })}>
            {asset.assigned_to ? 'Return Asset' : 'Assign Asset'}
          </button>
        </div>
      }
    >
      <div className="grid-2">
        {/* Left - Asset Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 15 }}>Asset Information</h3>
              <span className={`badge ${statusBadge[asset.status] || 'badge-neutral'}`}>{asset.status}</span>
            </div>
            <div className="form-grid-2">
              <Field label="Asset No" value={asset.asset_no} />
              <Field label="Asset Type" value={asset.asset_type} />
              <Field label="Make" value={asset.make} />
              <Field label="Model" value={asset.model} />
              <Field label="Serial Number" value={asset.serial_number} />
              <Field label="OS" value={asset.os} />
              <Field label="Storage" value={asset.storage} />
              <Field label="City" value={asset.city} />
              <Field label="Department" value={asset.department} />
              <Field label="Classification" value={asset.classification} />
              <Field label="Vendor" value={asset.vendor} />
            </div>
            {asset.notes && (
              <div style={{ marginTop: 10, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', fontSize: 13 }}>
                <strong>Notes:</strong> {asset.notes}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Warranty & AMC</h3>
            <div className="form-grid-2">
              <Field label="Purchase Date" value={asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString('en-IN') : null} />
              <Field label="Warranty Expiry" value={asset.warranty_expiry ? new Date(asset.warranty_expiry).toLocaleDateString('en-IN') : null} />
              <Field label="AMC Expiry" value={asset.amc_expiry ? new Date(asset.amc_expiry).toLocaleDateString('en-IN') : null} />
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Warranty Status</div>
                {asset.warranty_expiry ? (
                  warrantyExpired
                    ? <span className="badge badge-danger">Expired</span>
                    : <span className="badge badge-success">Active</span>
                ) : <span style={{ color: 'var(--text-secondary)' }}>Nil</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Right - Assignment + QR + History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Current Assignment</h3>
            {asset.assigned_to ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px', background: 'var(--success-soft)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--success)' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--success)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700 }}>
                  {asset.assigned_to_name?.[0]}
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{asset.assigned_to_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{asset.emp_department || 'Nil'} · {asset.emp_code || 'Nil'}</div>
                  {asset.emp_email && <div style={{ fontSize: 12, color: 'var(--info)' }}>{asset.emp_email}</div>}
                  {asset.assigned_date && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Since {new Date(asset.assigned_date).toLocaleDateString('en-IN')}</div>}
                </div>
              </div>
            ) : (
              <div style={{ padding: '16px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
                This asset is currently unassigned (Spare)
              </div>
            )}
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Asset QR Code</h3>
            <div style={{ display: 'inline-block', padding: 16, background: '#fff', borderRadius: 8, border: '1px solid var(--border)' }}>
              <QRCodeSVG value={`${process.env.REACT_APP_FRONTEND_URL || 'http://localhost:3000'}/assets/${id}`} size={140} />
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10 }}>Scan to view asset details</p>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>Asset History</h3>
            {history.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>No history recorded yet</p>
            ) : (
              <div className="timeline">
                {history.map((h, i) => (
                  <div key={i} className="timeline-item">
                    <div className="timeline-dot" style={{ background: h.action === 'Assigned' ? '#00b894' : h.action === 'Returned' ? '#0984e3' : h.action === 'Disposed' ? '#d63031' : '#e94560' }} />
                    <p style={{ fontWeight: 600 }}>{h.action}
                      {h.to_emp && <span style={{ fontWeight: 400 }}> → {h.to_emp}</span>}
                      {h.from_emp && !h.to_emp && <span style={{ fontWeight: 400 }}> from {h.from_emp}</span>}
                    </p>
                    {h.notes && <p style={{ marginTop: 2, color: 'var(--text-secondary)' }}>{h.notes}</p>}
                    <span>{h.performed_by_name || 'System'} · {new Date(h.performed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
