import { Navigate, Outlet, Route, Routes } from 'react-router';
import ErrorNotice from './components/ErrorNotice.jsx';
import Layout from './components/Layout.jsx';
import { useAuth } from './lib/auth.jsx';
import AuthPage from './pages/AuthPage.jsx';
import PatientReportsPage from './pages/PatientReportsPage.jsx';
import PatientsPage from './pages/PatientsPage.jsx';
import ReadingsPage from './pages/ReadingsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import SharingPage from './pages/SharingPage.jsx';

function homePath(user) {
  if (!user) return '/login';
  return user.role === 'DOCTOR' ? '/patients' : '/readings';
}

function GuestOnly() {
  const { user } = useAuth();
  return user ? <Navigate to={homePath(user)} replace /> : <Outlet />;
}

function MembersOnly() {
  return useAuth().user ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App() {
  const { status, message, user, loadUser } = useAuth();

  if (status === 'loading') return <p className="shell py-10">Loading…</p>;
  if (status === 'error') {
    return (
      <div className="shell py-10">
        <ErrorNotice message={message} onRetry={loadUser} />
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      </Route>
      <Route element={<MembersOnly />}>
        {user?.role === 'DOCTOR' ? (
          <>
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:id" element={<PatientReportsPage />} />
          </>
        ) : (
          <>
            <Route path="/readings" element={<ReadingsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/sharing" element={<SharingPage />} />
          </>
        )}
      </Route>
      <Route path="*" element={<Navigate to={homePath(user)} replace />} />
    </Routes>
  );
}
