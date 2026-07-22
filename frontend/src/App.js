import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Auth/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import Assets from './pages/Assets/Assets';
import AssetDetail from './pages/Assets/AssetDetail';
import AssetForm from './pages/Assets/AssetForm';
import Handover from './pages/Assets/Handover';
import Employees from './pages/Employees/Employees';
import EmployeeDetail from './pages/Employees/EmployeeDetail';
import Alerts from './pages/Alerts/Alerts';
import Reports from './pages/Reports/Reports';
import AssetHistory from './pages/AssetHistory/AssetHistory';
import AIAssistant from './pages/AI/AIAssistant';
import Admin from './pages/Admin/Admin';
import ConcernManagement from './pages/Tokens/ConcernManagement';
import EmployeeDashboard from './pages/Employee/EmployeeDashboard';
import './index.css';

const PrivateRoute = ({ children, adminOnly }) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ color: '#fff', fontSize: 28, marginBottom: 20 }}>Asset<span style={{ color: '#e94560' }}>Nest</span></h1>
        <div style={{ width: 36, height: 36, border: '3px solid rgba(255,255,255,0.2)', borderTopColor: '#e94560', borderRadius: '50%', animation: 'spin .7s linear infinite', margin: '0 auto' }} />
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'employee') return <Navigate to="/my-assets" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

const EmployeeRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'employee') return <Navigate to="/dashboard" replace />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Employee self-service */}
          <Route path="/my-assets" element={<EmployeeRoute><EmployeeDashboard /></EmployeeRoute>} />

          {/* Admin / IT Staff */}
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/assets" element={<PrivateRoute><Assets /></PrivateRoute>} />
          <Route path="/assets/new" element={<PrivateRoute><AssetForm /></PrivateRoute>} />
          <Route path="/assets/:id" element={<PrivateRoute><AssetDetail /></PrivateRoute>} />
          <Route path="/assets/:id/edit" element={<PrivateRoute><AssetForm /></PrivateRoute>} />
          <Route path="/handover" element={<PrivateRoute><Handover /></PrivateRoute>} />
          <Route path="/employees" element={<PrivateRoute><Employees /></PrivateRoute>} />
          <Route path="/employees/:id" element={<PrivateRoute><EmployeeDetail /></PrivateRoute>} />
          <Route path="/alerts" element={<PrivateRoute><Alerts /></PrivateRoute>} />
          <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
          <Route path="/history" element={<PrivateRoute><AssetHistory /></PrivateRoute>} />
          <Route path="/ai" element={<PrivateRoute><AIAssistant /></PrivateRoute>} />
          <Route path="/concerns" element={<PrivateRoute><ConcernManagement /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute adminOnly><Admin /></PrivateRoute>} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
