import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import MainLayout from './components/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MarkAttendance from './pages/MarkAttendance';
import Profile from './pages/Profile';
import ProfessorProfile from './pages/ProfessorProfile';
import Settings from './pages/Settings';
import Students from './pages/Students';
import Notifications from './pages/Notifications';
import Reports from './pages/Reports';
import ManageProfessors from './pages/ManageProfessors';
import NotFound from './pages/NotFound';

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly = false }) => {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          <p className="text-slate-500 text-sm font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/mark-attendance" replace />;
  }

  return <MainLayout>{children}</MainLayout>;
};

function AppRoutes() {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user
            ? user.role === 'admin'
              ? <Navigate to="/dashboard" replace />
              : <Navigate to="/mark-attendance" replace />
            : <Login />
        }
      />

      <Route path="/dashboard" element={
        <ProtectedRoute adminOnly={true}>
          <Dashboard />
        </ProtectedRoute>
      } />

      <Route path="/mark-attendance" element={
        <ProtectedRoute>
          <MarkAttendance />
        </ProtectedRoute>
      } />

      <Route path="/students" element={
        <ProtectedRoute adminOnly={true}>
          <Students />
        </ProtectedRoute>
      } />

      <Route path="/reports" element={
        <ProtectedRoute>
          <Reports />
        </ProtectedRoute>
      } />

      <Route path="/notifications" element={
        <ProtectedRoute>
          <Notifications />
        </ProtectedRoute>
      } />

      <Route path="/profile" element={
        <ProtectedRoute>
          {user?.role === 'admin' ? <Profile /> : <ProfessorProfile />}
        </ProtectedRoute>
      } />

      <Route path="/settings" element={
        <ProtectedRoute adminOnly={true}>
          <Settings />
        </ProtectedRoute>
      } />

      <Route path="/manage-professors" element={
        <ProtectedRoute adminOnly={true}>
          <ManageProfessors />
        </ProtectedRoute>
      } />

      <Route
        path="/"
        element={
          user
            ? user.role === 'admin'
              ? <Navigate to="/dashboard" replace />
              : <Navigate to="/mark-attendance" replace />
            : <Navigate to="/login" replace />
        }
      />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          success: { duration: 3000 },
          error: { duration: 5000 }
        }}
      />
      <AppRoutes />
    </AuthProvider>
  );
}
