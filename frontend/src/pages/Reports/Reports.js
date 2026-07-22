import React, { useState } from 'react';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';
import useBranches from '../../hooks/useBranches';

const DEPARTMENTS = ['IT','SAS','Logistics','Marketing','HR','Finance','Operations','Management','Other'];

export default function Reports() {
  const { branches: CITIES } = useBranches();
  const [reportType, setReportType] = useState('city');
  const [filter, setFilter] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    try {
      const params = reportType === 'city' ? { city: filter } :
                     reportType === 'department' ? { department: filter } :
                     reportType === 'warranty' ? { status: 'In Use' } : {};
      const res = await api.get('/assets', { params: { ...params, limit: 500 } });
      setData(res.data);
    } finally { setLoading(false); }
  };

  const exportCSV = () => {
    if (!data?.data) return;
    const headers = ['ID','Type','Make','Model','Serial No','Status','City','Department','Assigned To','Warranty Expiry'];
    const rows = data.data.map(a => [
      a.id, a.asset_type, a.make, a.model, a.serial_number || '',
      a.status, a.city || '', a.department || '',
      a.assigned_to_name || '', a.warranty_expiry ? new Date(a.warranty_expiry).toLocaleDateString('en-IN') : ''
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AssetNest_Report_${reportType}_${filter || 'all'}_${new Date().toLocaleDateString('en-IN').replace(/\//g,'-')}.csv`;
    a.click();
  };

  const statusColors = { 'In Use': 'var(--success)', 'Spare': 'var(--info)', 'Faulty': 'var(--danger)', 'Disposed': 'var(--text-muted)' };

  return (
    <Layout title="Reports" subtitle="Generate and export asset reports">
      <div className="card mb-20">
        <h3 style={{ fontSize: 15, marginBottom: 16 }}>Report Configuration</h3>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group mb-0">
            <label className="form-label">Report Type</label>
            <select className="form-select" value={reportType} onChange={e => { setReportType(e.target.value); setFilter(''); setData(null); }} style={{ minWidth: 180 }}>
              <option value="city">By City</option>
              <option value="department">By Department</option>
              <option value="warranty">Warranty Status</option>
              <option value="all">All Assets</option>
            </select>
          </div>
          {reportType === 'city' && (
            <div className="form-group mb-0">
              <label className="form-label">Select City</label>
              <select className="form-select" value={filter} onChange={e => setFilter(e.target.value)} style={{ minWidth: 160 }}>
                <option value="">All Cities</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
          {reportType === 'department' && (
            <div className="form-group mb-0">
              <label className="form-label">Select Department</label>
              <select className="form-select" value={filter} onChange={e => setFilter(e.target.value)} style={{ minWidth: 160 }}>
                <option value="">All Departments</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}
          <button className="btn btn-primary" onClick={generateReport} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: 15, height: 15 }} /> Generating...</> : '📊 Generate Report'}
          </button>
          {data && (
            <button className="btn btn-secondary" onClick={exportCSV}>⬇ Export CSV</button>
          )}
        </div>
      </div>

      {data && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h3 style={{ fontSize: 15 }}>
                {reportType === 'city' ? `📍 City Report — ${filter || 'All Cities'}` :
                 reportType === 'department' ? `🏢 Department Report — ${filter || 'All Departments'}` :
                 reportType === 'warranty' ? '🔐 Warranty Status Report' : '📦 All Assets Report'}
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                Generated on {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · {data.total} assets
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              {['In Use','Spare','Faulty'].map(s => (
                <div key={s} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontFamily: 'Syne,sans-serif', fontWeight: 800, color: statusColors[s] }}>
                    {data.data.filter(a => a.status === s).length}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{s}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Type</th>
                  <th>Make / Model</th>
                  <th>Serial No</th>
                  <th>Status</th>
                  <th>City</th>
                  <th>Department</th>
                  <th>Assigned To</th>
                  <th>Warranty</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((a, i) => (
                  <tr key={a.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{i + 1}</td>
                    <td style={{ fontSize: 12 }}>{a.asset_type}</td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{a.make} {a.model}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{a.serial_number || '—'}</td>
                    <td>
                      <span style={{ fontSize: 12, fontWeight: 600, color: statusColors[a.status] || 'var(--text-secondary)' }}>● {a.status}</span>
                    </td>
                    <td style={{ fontSize: 13 }}>{a.city || '—'}</td>
                    <td style={{ fontSize: 13 }}>{a.department || '—'}</td>
                    <td style={{ fontSize: 13 }}>{a.assigned_to_name || '—'}</td>
                    <td style={{ fontSize: 12 }}>
                      {a.warranty_expiry ? (
                        <span style={{ color: new Date(a.warranty_expiry) < new Date() ? 'var(--danger)' : 'var(--success)' }}>
                          {new Date(a.warranty_expiry).toLocaleDateString('en-IN')}
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
