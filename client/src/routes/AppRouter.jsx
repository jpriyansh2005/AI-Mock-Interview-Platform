import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import Landing from '../pages/Landing';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import ForgotPassword from '../pages/ForgotPassword';
import ResetPassword from '../pages/ResetPassword';
import Dashboard from '../pages/Dashboard';
import DashboardLayout from '../layouts/DashboardLayout';
import Interviews from '../pages/Interviews';
import InterviewReplay from '../pages/InterviewReplay';
import Reports from '../pages/Reports';
import Resume from '../pages/Resume';
import Profile from '../pages/Profile';
import Settings from '../pages/Settings';
import InterviewSetup from '../pages/InterviewSetup';
import InterviewRoom from '../pages/InterviewRoom';
import PreInterviewLobby from '../pages/PreInterviewLobby';
import Report from '../pages/Report';
import NotFound from '../pages/NotFound';

/**
 * AppRouter — Central routing configuration.
 * All dashboard pages mapped to nested routes within DashboardLayout.
 */
const AppRouter = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected dashboard nested routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="interviews" element={<Interviews />} />
        <Route path="interviews/:interviewId" element={<InterviewReplay />} />
        <Route path="reports" element={<Reports />} />
        <Route path="resume" element={<Resume />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="pre-interview" element={<PreInterviewLobby />} />
        <Route path="interview-room" element={<InterviewRoom />} />
      </Route>

      {/* Legacy and extra functional routes */}
      <Route
        path="/interview/setup"
        element={
          <ProtectedRoute>
            <InterviewSetup />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/interview-setup"
        element={
          <ProtectedRoute>
            <InterviewSetup />
          </ProtectedRoute>
        }
      />
      <Route
        path="/interview/room"
        element={
          <ProtectedRoute>
            <InterviewRoom />
          </ProtectedRoute>
        }
      />
      <Route
        path="/report/:id"
        element={
          <ProtectedRoute>
            <Report />
          </ProtectedRoute>
        }
      />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRouter;
