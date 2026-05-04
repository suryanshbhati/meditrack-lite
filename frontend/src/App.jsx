import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layouts
import PatientLayout from './layouts/PatientLayout';
import DoctorLayout  from './layouts/DoctorLayout';
import AdminLayout    from './layouts/AdminLayout';

// Auth Pages
import Login    from './pages/auth/Login';
import Register from './pages/auth/Register';

// Patient Pages
import PatientDashboard from './pages/patient/Dashboard';
import MyRecords        from './pages/patient/MyRecords';
import UploadRecord     from './pages/patient/UploadRecord';
import SearchRecords    from './pages/patient/SearchRecords';
import ShareAccess      from './pages/patient/ShareAccess';
import AccessLogs       from './pages/patient/AccessLogs';
import AIRecommend      from './pages/patient/AIRecommend';

// Doctor Pages
import DoctorDashboard from './pages/doctor/Dashboard';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';

// Loading Screen
const LoadingScreen = () => (
  <div className="min-h-screen bg-slate-950 flex items-center justify-center">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin mx-auto mb-3" />
      <p className="text-slate-500 text-sm">Loading...</p>
    </div>
  </div>
);

// Protected Route
const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) return <Navigate to="/login" replace />;

  // ✅ Extra safety: if doctor not approved, send to login
  if (user.role === 'doctor' && user.isApproved === false) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    if (user.role === 'admin')  return <Navigate to="/admin/dashboard"   replace />;
    if (user.role === 'doctor') return <Navigate to="/doctor/dashboard"  replace />;
    return                             <Navigate to="/patient/dashboard" replace />;
  }

  return children;
};

// Public Route (redirect if already logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) {
    // Redirect based on role
    if (user.role === 'admin')  return <Navigate to="/admin/dashboard"   replace />;
    if (user.role === 'doctor') return <Navigate to="/doctor/dashboard"  replace />;
    return                             <Navigate to="/patient/dashboard" replace />;
  }
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"         element={<Navigate to="/login" replace />} />
      <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Patient Routes */}
      <Route path="/patient" element={
        <ProtectedRoute role="patient"><PatientLayout /></ProtectedRoute>
      }>
        <Route index                element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard"     element={<PatientDashboard />} />
        <Route path="records"       element={<MyRecords />} />
        <Route path="upload"        element={<UploadRecord />} />
        <Route path="search"        element={<SearchRecords />} />
        <Route path="share"         element={<ShareAccess />} />
        <Route path="logs"          element={<AccessLogs />} />
        <Route path="ai-recommend"  element={<AIRecommend />} />
      </Route>

      {/* Doctor Routes */}
      <Route path="/doctor" element={
        <ProtectedRoute role="doctor"><DoctorLayout /></ProtectedRoute>
      }>
        <Route index            element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DoctorDashboard />} />
      </Route>

      {/* ── Admin Routes ── */}
      <Route path="/admin" element={
        <ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>
      }>
        <Route index            element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: '13px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}