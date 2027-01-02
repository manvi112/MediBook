import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import AuthShell from './AuthShell';
import Spinner from '@/components/common/Spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PatientSignupForm from './PatientSignupForm';
import DoctorSignupForm from './DoctorSignupForm';
import { useAuth } from '@/context/useAuth';
import { homeFor } from '@/utils/routes';

const TITLES = {
  patient: 'Create your account',
  doctor: 'Register as a doctor',
};

const SignupPage = ({ initialRole = 'patient' }) => {
  const { user, loading } = useAuth();
  const [role, setRole] = useState(initialRole);
  const [registered, setRegistered] = useState(false);

  if (loading) return <Spinner fullScreen label="Checking your session" />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  return (
    <AuthShell
      wide
      title={registered ? 'Registration received' : TITLES[role]}
      footer={registered ? null : (
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium underline underline-offset-4 transition-opacity hover:opacity-70"
          >
            Sign in
          </Link>
        </>
      )}
    >
      <Tabs value={role} onValueChange={setRole}>
       
        <TabsList hidden={registered} className="mb-6 grid w-full grid-cols-2 gap-1 rounded-[12px] border border-border bg-muted p-1 group-data-horizontal/tabs:h-12">
          <TabsTrigger
            value="patient"
            className="rounded-[8px] px-4 text-sm data-active:bg-primary/20 data-active:font-semibold data-active:shadow-none! dark:data-active:bg-primary/20 focus-visible:border-transparent focus-visible:ring-2 focus-visible:outline-none"
          >
            Patient
          </TabsTrigger>
          <TabsTrigger
            value="doctor"
            className="rounded-[8px] px-4 text-sm data-active:bg-primary/20 data-active:font-semibold data-active:shadow-none! dark:data-active:bg-primary/20 focus-visible:border-transparent focus-visible:ring-2 focus-visible:outline-none"
          >
            Doctor
          </TabsTrigger>
        </TabsList>

        <TabsContent value="patient">
          <PatientSignupForm />
        </TabsContent>

        <TabsContent value="doctor">
          <DoctorSignupForm onSubmitted={() => setRegistered(true)} />
        </TabsContent>
      </Tabs>
    </AuthShell>
  );
};

export default SignupPage;
