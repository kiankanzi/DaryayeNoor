import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useSession } from './lib/session';
import { on } from './lib/features';
import { Layout } from './components/Layout';
import { Toaster } from './components/ui';
import { checkChatEscalations, checkConsultTimers } from './data/api';
import { PatientLogin, StaffLogin } from './pages/Login';
import { PatientHome } from './pages/patient/Home';
import { Book } from './pages/patient/Book';
import { Appointments } from './pages/patient/Appointments';
import { ConsultRoom } from './pages/ConsultRoom';
import { PatientChat } from './pages/patient/Chat';
import { Assistant } from './pages/patient/Assistant';
import { History } from './pages/patient/History';
import { Records } from './pages/patient/Records';
import { Plans } from './pages/patient/Plans';
import { Payments } from './pages/patient/Payments';
import { Forms } from './pages/patient/Forms';
import { Care } from './pages/patient/Care';
import { Profile } from './pages/patient/Profile';
import { Notifications } from './pages/Notifications';
import { StaffDashboard } from './pages/staff/Dashboard';
import { Requests } from './pages/staff/Requests';
import { ClinicCalendar } from './pages/staff/Calendar';
import { PatientsList, PatientDetail } from './pages/staff/Patients';
import { StaffInbox } from './pages/staff/Inbox';
import { Billing } from './pages/staff/Billing';
import { UsersAdmin } from './pages/staff/Users';
import { KnowledgeBase } from './pages/staff/KnowledgeBase';
import { SettingsPage } from './pages/staff/Settings';
import { Activity } from './pages/staff/Activity';

export function App() {
  const { user } = useSession();

  // Unanswered-chat escalation runs in the browser for the demo; a server job does this in production.
  useEffect(() => {
    const tick = () => { checkChatEscalations(); checkConsultTimers(); };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!user) return (
    <>
      <Routes>
        <Route path="/staff" element={<StaffLogin />} />
        <Route path="*" element={<PatientLogin />} />
      </Routes>
      <Toaster />
    </>
  );

  const staff = user.role !== 'patient';
  return (
    <>
      <Routes>
        <Route path="/consult/:id" element={<ConsultRoom />} />
        <Route path="/video/:id" element={<ConsultRoom />} />
        <Route path="*" element={
          <Layout>
            <Routes>
              {staff ? (
                <>
                  <Route path="/" element={<Navigate to="/admin" replace />} />
                  <Route path="/admin" element={<StaffDashboard />} />
                  <Route path="/admin/requests" element={<Requests />} />
                  <Route path="/admin/calendar" element={<ClinicCalendar />} />
                  <Route path="/admin/patients" element={<PatientsList />} />
                  <Route path="/admin/patients/:id" element={<PatientDetail />} />
                  <Route path="/admin/inbox" element={<StaffInbox />} />
                  {on('payments') && <Route path="/admin/billing" element={<Billing />} />}
                  {user.role === 'admin' && (
                    <>
                      <Route path="/admin/users" element={<UsersAdmin />} />
                      {on('assistant') && <Route path="/admin/kb" element={<KnowledgeBase />} />}
                      <Route path="/admin/settings" element={<SettingsPage />} />
                      <Route path="/admin/activity" element={<Activity />} />
                    </>
                  )}
                </>
              ) : (
                <>
                  <Route path="/" element={<PatientHome />} />
                  <Route path="/book" element={<Book />} />
                  <Route path="/appointments" element={<Appointments />} />
                  <Route path="/chat" element={<PatientChat />} />
                  {on('assistant') && <Route path="/ai" element={<Assistant />} />}
                  <Route path="/history" element={<History />} />
                  {on('records') && <Route path="/records" element={<Records />} />}
                  <Route path="/plans" element={<Plans />} />
                  {on('payments') && <Route path="/payments" element={<Payments />} />}
                  {on('forms') && <Route path="/forms" element={<Forms />} />}
                  {on('care') && <Route path="/care" element={<Care />} />}
                  <Route path="/profile" element={<Profile />} />
                </>
              )}
              <Route path="/notifications" element={<Notifications />} />
              <Route path="*" element={<Navigate to={staff ? '/admin' : '/'} replace />} />
            </Routes>
          </Layout>
        } />
      </Routes>
      <Toaster />
    </>
  );
}
