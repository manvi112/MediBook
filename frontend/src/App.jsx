import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import PatientApp from './pages/patient/PatientApp';
import MyAppointments from './pages/patient/MyAppointments';
import FindDoctors from './pages/patient/FindDoctors';
import BookAppointment from './pages/patient/BookAppointment';
import Profile from './pages/patient/Profile';
import DoctorApp from './pages/doctor/DoctorApp';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorPatients from './pages/doctor/DoctorPatients';
import DoctorRefunds from './pages/doctor/DoctorRefunds';
import Availability from './pages/doctor/Availability';
import DoctorProfile from './pages/doctor/DoctorProfile';
import AdminApp from './pages/admin/AdminApp';
import PendingDoctors from './pages/admin/PendingDoctors';
import AdminUsers from './pages/admin/AdminUsers';
import ChangePassword from './pages/shared/ChangePassword';
import RequireVerified from './components/doctor/RequireVerified';

const App = () => (
  <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/signup/doctor" element={<SignupPage initialRole="doctor" />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />

    <Route element={<ProtectedRoute allow={['patient']} />}>
      <Route path="/patient" element={<PatientApp />}>
        <Route index element={<Navigate to="appointments" replace />} />
        <Route path="appointments" element={<MyAppointments />} />
        <Route path="doctors" element={<FindDoctors />} />
        <Route path="doctors/:doctorId" element={<BookAppointment />} />
        <Route path="profile" element={<Profile />} />
        <Route path="change-password" element={<ChangePassword />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute allow={['doctor']} />}>
      <Route path="/doctor" element={<DoctorApp />}>
        <Route index element={<Navigate to="appointments" replace />} />
        <Route element={<RequireVerified />}>
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="patients" element={<DoctorPatients />} />
          <Route path="refunds" element={<DoctorRefunds />} />
          <Route path="availability" element={<Availability />} />
        </Route>
        <Route path="profile" element={<DoctorProfile />} />
        <Route path="change-password" element={<ChangePassword />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute allow={['admin']} />}>
      <Route path="/admin" element={<AdminApp />}>
        <Route index element={<Navigate to="doctors" replace />} />
        <Route path="doctors" element={<PendingDoctors />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="change-password" element={<ChangePassword />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
