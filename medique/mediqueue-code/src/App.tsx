import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppShell } from '@/components/layout/AppShell'
import { RequireAuth, RequireSession } from '@/components/layout/RequireAuth'
import { SessionProvider, useSession } from '@/lib/session'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { HelpPage } from '@/pages/HelpPage'
import { LandingPage } from '@/pages/LandingPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { RoleSelectionPage } from '@/pages/RoleSelectionPage'
import { SignInPage } from '@/pages/SignInPage'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'
import { DoctorAvailabilityPage } from '@/pages/doctor/AvailabilityPage'
import { DoctorConsultationPage } from '@/pages/doctor/ConsultationPage'
import { DoctorClaimPage } from '@/pages/doctor/ClaimPage'
import { DoctorQueuePage } from '@/pages/doctor/QueuePage'
import { AppointmentDetailPage } from '@/pages/patient/AppointmentDetailPage'
import { AppointmentsPage } from '@/pages/patient/AppointmentsPage'
import { DoctorsPage } from '@/pages/patient/DoctorsPage'
import { PatientDashboardPage } from '@/pages/patient/DashboardPage'
import { DoctorDetailPage } from '@/pages/patient/DoctorDetailPage'
import { FindCarePage } from '@/pages/patient/FindCarePage'
import { MedicalRecordPage } from '@/pages/patient/MedicalRecordPage'
import { HospitalDetailPage } from '@/pages/patient/HospitalDetailPage'

function RoleHome() {
  const { me } = useSession()
  if (me?.user.role === 'doctor') return <Navigate to="/app/doctor" replace />
  return <PatientDashboardPage />
}

function PatientOnly({ children }: { children: ReactNode }) {
  const { me } = useSession()
  if (me?.user.role === 'doctor') return <Navigate to="/app/doctor" replace />
  return <>{children}</>
}

function DoctorOnly({ children }: { children: ReactNode }) {
  const { me } = useSession()
  if (me?.user.role !== 'doctor') return <Navigate to="/app" replace />
  return <>{children}</>
}

export function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          {/* The role selection screen is the entry point on every visit. */}
          <Route path="/" element={<RoleSelectionPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/about" element={<LandingPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route
            path="/onboarding"
            element={
              <RequireSession>
                <OnboardingPage />
              </RequireSession>
            }
          />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<RoleHome />} />
            <Route
              path="doctors"
              element={
                <PatientOnly>
                  <DoctorsPage />
                </PatientOnly>
              }
            />
            <Route
              path="care"
              element={
                <PatientOnly>
                  <FindCarePage />
                </PatientOnly>
              }
            />
            <Route
              path="hospitals/:hospitalId"
              element={
                <PatientOnly>
                  <HospitalDetailPage />
                </PatientOnly>
              }
            />
            <Route
              path="doctors/:doctorId"
              element={
                <PatientOnly>
                  <DoctorDetailPage />
                </PatientOnly>
              }
            />
            <Route
              path="appointments"
              element={
                <PatientOnly>
                  <AppointmentsPage />
                </PatientOnly>
              }
            />
            <Route
              path="appointments/:appointmentId"
              element={
                <PatientOnly>
                  <AppointmentDetailPage />
                </PatientOnly>
              }
            />
            <Route
              path="doctor"
              element={
                <DoctorOnly>
                  <DoctorQueuePage />
                </DoctorOnly>
              }
            />
            <Route
              path="doctor/appointments/:appointmentId"
              element={
                <DoctorOnly>
                  <AppointmentDetailPage />
                </DoctorOnly>
              }
            />
            <Route
              path="doctor/appointments/:appointmentId/consultation"
              element={
                <DoctorOnly>
                  <DoctorConsultationPage />
                </DoctorOnly>
              }
            />
            <Route
              path="doctor/availability"
              element={
                <DoctorOnly>
                  <DoctorAvailabilityPage />
                </DoctorOnly>
              }
            />
            <Route
              path="doctor/claim"
              element={
                <DoctorOnly>
                  <DoctorClaimPage />
                </DoctorOnly>
              }
            />
            <Route
              path="records/:recordId"
              element={
                <PatientOnly>
                  <MedicalRecordPage />
                </PatientOnly>
              }
            />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  )
}
