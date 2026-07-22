import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Icon = ({ name }) => {
  const icons = {
    dashboard: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1" strokeWidth="2"/><rect x="14" y="3" width="7" height="7" rx="1" strokeWidth="2"/><rect x="3" y="14" width="7" height="7" rx="1" strokeWidth="2"/><rect x="14" y="14" width="7" height="7" rx="1" strokeWidth="2"/></svg>,
    laptop: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect x="2" y="4" width="20" height="14" rx="2" strokeWidth="2"/><path d="M2 20h20" strokeWidth="2"/></svg>,
    employees: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" strokeWidth="2"/><circle cx="9" cy="7" r="4" strokeWidth="2"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" strokeWidth="2"/></svg>,
    alert: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" strokeWidth="2"/><line x1="12" y1="9" x2="12" y2="13" strokeWidth="2"/><line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2"/></svg>,
    report: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" strokeWidth="2"/><polyline points="14 2 14 8 20 8" strokeWidth="2"/><line x1="16" y1="13" x2="8" y2="13" strokeWidth="2"/><line x1="16" y1="17" x2="8" y2="17" strokeWidth="2"/></svg>,
    history: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="10" strokeWidth="2"/><polyline points="12 6 12 12 16 14" strokeWidth="2"/></svg>,
    ai: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="3" strokeWidth="2"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" strokeWidth="2"/></svg>,
    settings: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="3" strokeWidth="2"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeWidth="2"/></svg>,
    handover: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" strokeWidth="2"/></svg>,
    ticket: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v5m18 0v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5m18 0a2 2 0 01-2 2H5a2 2 0 01-2-2" strokeWidth="2"/></svg>,
    logout: <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" strokeWidth="2"/></svg>,
  };
  return icons[name] || null;
};

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navTo = (path) => navigate(path);
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h1>Asset<span>Nest</span></h1>
        <p>SBSI IT Asset Management</p>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Overview</div>
        <button className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navTo('/dashboard')}>
          <Icon name="dashboard" /> Dashboard
        </button>

        <div className="nav-section-label">Assets</div>
        <button className={`nav-item ${isActive('/assets') ? 'active' : ''}`} onClick={() => navTo('/assets')}>
          <Icon name="laptop" /> All Assets
        </button>
        <button className={`nav-item ${isActive('/handover') ? 'active' : ''}`} onClick={() => navTo('/handover')}>
          <Icon name="handover" /> Check-in / Out
        </button>
        <button className={`nav-item ${isActive('/employees') ? 'active' : ''}`} onClick={() => navTo('/employees')}>
          <Icon name="employees" /> Employees
        </button>

        <div className="nav-section-label">Monitoring</div>
        <button className={`nav-item ${isActive('/alerts') ? 'active' : ''}`} onClick={() => navTo('/alerts')}>
          <Icon name="alert" /> Alerts
        </button>
        <button className={`nav-item ${isActive('/concerns') ? 'active' : ''}`} onClick={() => navTo('/concerns')}>
          <Icon name="ticket" /> Concern Management
        </button>
        <button className={`nav-item ${isActive('/reports') ? 'active' : ''}`} onClick={() => navTo('/reports')}>
          <Icon name="report" /> Reports
        </button>
        <button className={`nav-item ${isActive('/history') ? 'active' : ''}`} onClick={() => navTo('/history')}>
          <Icon name="history" /> Asset History
        </button>
        <button className={`nav-item ${isActive('/ai') ? 'active' : ''}`} onClick={() => navTo('/ai')}>
          <Icon name="ai" /> AI Assistant
        </button>

        {isAdmin && (
          <>
            <div className="nav-section-label">Admin</div>
            <button className={`nav-item ${isActive('/admin') ? 'active' : ''}`} onClick={() => navTo('/admin')}>
              <Icon name="settings" /> Settings & Import
            </button>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div>
              <p style={{ color: '#fff', fontSize: '13px', fontWeight: 500 }}>{user?.name}</p>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px', textTransform: 'capitalize' }}>{user?.role?.replace('_', ' ')}</span>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={logout} style={{ color: 'rgba(255,255,255,0.4)', padding: '6px' }} title="Logout">
            <Icon name="logout" />
          </button>
        </div>
      </div>
    </div>
  );
}
