import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const statusColors = { 'In Use': '#00b894', 'Spare': '#0984e3', 'Faulty': '#d63031', 'Disposed': '#b2bec3' };

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then(res => {
      setStats(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Layout title="Dashboard"><div className="loading-center"><div className="spinner" style={{ width: 36, height: 36 }} /></div></Layout>;
  if (!stats) return <Layout title="Dashboard"><p>Failed to load stats</p></Layout>;

  const { totals, cityStats, expiringWarranty, recentActivity } = stats;

  const pieData = [
    { name: 'In Use', value: parseInt(totals.in_use) || 0 },
    { name: 'Spare', value: parseInt(totals.spare) || 0 },
    { name: 'Faulty', value: parseInt(totals.faulty) || 0 },
  ];

  const statCards = [
    { label: 'Total Assets', value: totals.total, color: '#e94560', bg: 'rgba(233,69,96,0.1)', icon: '📦' },
    { label: 'In Use', value: totals.in_use || 0, color: '#00b894', bg: 'rgba(0,184,148,0.1)', icon: '✅' },
    { label: 'Spare', value: totals.spare || 0, color: '#0984e3', bg: 'rgba(9,132,227,0.1)', icon: '🗄️' },
    { label: 'Laptops', value: totals.laptops || 0, color: '#6c5ce7', bg: 'rgba(108,92,231,0.1)', icon: '💻' },
    { label: 'iPads', value: totals.ipads || 0, color: '#fd79a8', bg: 'rgba(253,121,168,0.1)', icon: '📱' },
    { label: 'Missing Serial', value: totals.missing_serial || 0, color: '#e17055', bg: 'rgba(225,112,85,0.1)', icon: '⚠️' },
  ];

  const actionLabel = { Created: 'Added', Assigned: 'Assigned to', Returned: 'Returned by', Updated: 'Updated', Disposed: 'Disposed', 'Status Changed': 'Status changed' };

  return (
    <Layout title="Dashboard" subtitle="AssetNest — SBSI IT Asset Overview">
      {/* Stat Cards */}
      <div className="grid-3 mb-24" style={{ gridTemplateColumns: 'repeat(6,1fr)', gap: 16 }}>
        {statCards.map(s => (
          <div key={s.label} className="card" style={{ padding: '18px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: 26, marginBottom: 8 }}>{s.icon}</div>
            <div style={{ fontFamily: 'DM Sans,sans-serif', fontSize: 26, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 3 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2 mb-24">
        {/* City Distribution */}
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>Assets by City</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={cityStats} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="city" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#e94560" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Pie */}
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>Asset Status Split</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false} fontSize={11}>
                {pieData.map((entry) => <Cell key={entry.name} fill={statusColors[entry.name]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap', marginTop: 8 }}>
            {pieData.map(d => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: statusColors[d.name] }} />
                {d.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Expiring Warranties */}
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>⚠️ Warranties Expiring (90 days)</h3>
          {expiringWarranty.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>No warranties expiring soon</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {expiringWarranty.map(a => (
                <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)' }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{a.make} {a.model}</p>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.asset_type} · {a.city}</span>
                  </div>
                  <span className={`badge ${a.days_left <= 30 ? 'badge-danger' : 'badge-warning'}`}>
                    {a.days_left}d left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>Recent Activity</h3>
          <div className="timeline">
            {recentActivity.map((item, i) => (
              <div key={i} className="timeline-item">
                <div className="timeline-dot" />
                <p>{actionLabel[item.action] || item.action} — <strong>{item.make} {item.model}</strong></p>
                <span>{item.by_user} · {new Date(item.performed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}