import React, { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import TitleBar    from './components/TitleBar';
import Sidebar     from './components/Sidebar';
import LoadingScreen from './components/LoadingScreen';

const Login             = lazy(()=>import('./pages/Login'));
const Register          = lazy(()=>import('./pages/Register'));
const Dashboard         = lazy(()=>import('./pages/Dashboard'));
const Assessment        = lazy(()=>import('./pages/Assessment'));
const TextAnalysis      = lazy(()=>import('./pages/TextAnalysis'));
const AudioAnalysis     = lazy(()=>import('./pages/AudioAnalysis'));
const FacialAnalysis    = lazy(()=>import('./pages/FacialAnalysis'));
const FusionAnalysis    = lazy(()=>import('./pages/FusionAnalysis'));
const BehavioralAnalysis= lazy(()=>import('./pages/BehavioralAnalysis'));
const Chatbot           = lazy(()=>import('./pages/Chatbot'));
const MoodCalendar      = lazy(()=>import('./pages/MoodCalendar'));
const Reports           = lazy(()=>import('./pages/Reports'));
const Forecasting       = lazy(()=>import('./pages/Forecasting'));
const Gamification      = lazy(()=>import('./pages/Gamification'));
const BurnoutCheck      = lazy(()=>import('./pages/BurnoutCheck'));
const Settings          = lazy(()=>import('./pages/Settings'));
const AdminDashboard    = lazy(()=>import('./pages/admin/AdminDashboard'));
const AdminUsers        = lazy(()=>import('./pages/admin/AdminUsers'));
const AdminAlerts       = lazy(()=>import('./pages/admin/AdminAlerts'));
const AdminDatasets     = lazy(()=>import('./pages/admin/AdminDatasets'));
const AdminAIMetrics    = lazy(()=>import('./pages/admin/AdminAIMetrics'));
const AdminSystemHealth = lazy(()=>import('./pages/admin/AdminSystemHealth'));

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen flex-col overflow-hidden" style={{ background: 'var(--void)' }}>
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto relative"
          style={{
            backgroundImage: 'linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px)',
            backgroundSize: '40px 40px',
          }}>
          <Suspense fallback={<LoadingScreen />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { isAuthenticated } = useAuthStore();
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          {/* Public */}
          <Route path="/login"    element={!isAuthenticated ? <Login />    : <Navigate to="/dashboard" />} />
          <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" />} />

          {/* User */}
          <Route path="/dashboard"          element={<PrivateRoute><AppLayout><Dashboard /></AppLayout></PrivateRoute>} />
          <Route path="/assessment"         element={<PrivateRoute><AppLayout><Assessment /></AppLayout></PrivateRoute>} />
          <Route path="/analyze/text"       element={<PrivateRoute><AppLayout><TextAnalysis /></AppLayout></PrivateRoute>} />
          <Route path="/analyze/audio"      element={<PrivateRoute><AppLayout><AudioAnalysis /></AppLayout></PrivateRoute>} />
          <Route path="/analyze/facial"     element={<PrivateRoute><AppLayout><FacialAnalysis /></AppLayout></PrivateRoute>} />
          <Route path="/analyze/fusion"     element={<PrivateRoute><AppLayout><FusionAnalysis /></AppLayout></PrivateRoute>} />
          <Route path="/analyze/behavioral" element={<PrivateRoute><AppLayout><BehavioralAnalysis /></AppLayout></PrivateRoute>} />
          <Route path="/chatbot"            element={<PrivateRoute><AppLayout><Chatbot /></AppLayout></PrivateRoute>} />
          <Route path="/mood"               element={<PrivateRoute><AppLayout><MoodCalendar /></AppLayout></PrivateRoute>} />
          <Route path="/reports"            element={<PrivateRoute><AppLayout><Reports /></AppLayout></PrivateRoute>} />
          <Route path="/forecasting"        element={<PrivateRoute><AppLayout><Forecasting /></AppLayout></PrivateRoute>} />
          <Route path="/burnout"            element={<PrivateRoute><AppLayout><BurnoutCheck /></AppLayout></PrivateRoute>} />
          <Route path="/gamification"       element={<PrivateRoute><AppLayout><Gamification /></AppLayout></PrivateRoute>} />
          <Route path="/settings"           element={<PrivateRoute><AppLayout><Settings /></AppLayout></PrivateRoute>} />

          {/* Admin */}
          <Route path="/admin"                element={<AdminRoute><AppLayout><AdminDashboard /></AppLayout></AdminRoute>} />
          <Route path="/admin/users"          element={<AdminRoute><AppLayout><AdminUsers /></AppLayout></AdminRoute>} />
          <Route path="/admin/alerts"         element={<AdminRoute><AppLayout><AdminAlerts /></AppLayout></AdminRoute>} />
          <Route path="/admin/datasets"       element={<AdminRoute><AppLayout><AdminDatasets /></AppLayout></AdminRoute>} />
          <Route path="/admin/ai-metrics"     element={<AdminRoute><AppLayout><AdminAIMetrics /></AppLayout></AdminRoute>} />
          <Route path="/admin/system-health"  element={<AdminRoute><AppLayout><AdminSystemHealth /></AppLayout></AdminRoute>} />

          <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
