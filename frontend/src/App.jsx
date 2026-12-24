import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

const Login = lazy(() => import('./pages/Login'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ManagerDashboard = lazy(() => import('./pages/ManagerDashboard'));
const EmployeeDashboard = lazy(() => import('./pages/EmployeeDashboard'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const EmployeeManagementPage = lazy(() => import('./pages/EmployeeManagementPage'));
const ManagerTeamPage = lazy(() => import('./pages/ManagerTeamPage'));
const DepartmentsPage = lazy(() => import('./pages/DepartmentsPage'));
const OrganizationProjectsPage = lazy(() => import('./pages/OrganizationProjectsPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const TaskManagementPage = lazy(() => import('./pages/TaskManagementPage'));
const MyTasksPage = lazy(() => import('./pages/MyTasksPage'));
const MyProjectsPage = lazy(() => import('./pages/MyProjectsPage'));
const MyWorkloadPage = lazy(() => import('./pages/MyWorkloadPage'));
const MyNotificationsPage = lazy(() => import('./pages/MyNotificationsPage'));
const MyProfilePage = lazy(() => import('./pages/MyProfilePage'));
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const RolesPage = lazy(() => import('./pages/RolesPage'));
const RiskDelayPage = lazy(() => import('./pages/RiskDelayPage'));
const RootCauseSolutionsPage = lazy(() => import('./pages/RootCauseSolutionsPage'));
const BottleneckDetectionPage = lazy(() => import('./pages/BottleneckDetectionPage'));
const WhatIfAnalysisPage = lazy(() => import('./pages/WhatIfAnalysisPage'));
const TeamChatPage = lazy(() => import('./pages/TeamChatPage'));
const MeetingHubPage = lazy(() => import('./pages/MeetingHubPage'));

const DashboardRouter = () => {
  const { user } = useAuth();
  const role = (user?.role || '').trim().toLowerCase();
  if (role === 'admin') return <AdminDashboard />;
  if (role === 'manager' || role === 'main manager') return <ManagerDashboard />;
  return <EmployeeDashboard />;
};

const Layout = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto w-full min-w-0">
          <Suspense fallback={<div className="p-8 text-slate-500">Loading page...</div>}>
            <Routes>
              <Route path="/dashboard" element={<DashboardRouter />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/employees" element={<EmployeeManagementPage />} />
              <Route path="/team" element={<ManagerTeamPage />} />
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/org-projects" element={<OrganizationProjectsPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/tasks" element={<TaskManagementPage />} />
              <Route path="/team-chat" element={<TeamChatPage />} />
              <Route path="/meetings" element={<MeetingHubPage />} />
              <Route path="/workload" element={<ManagerDashboard />} />
              <Route path="/my-tasks" element={<MyTasksPage />} />
              <Route path="/my-projects" element={<MyProjectsPage />} />
              <Route path="/my-workload" element={<MyWorkloadPage />} />
              <Route path="/my-notifications" element={<MyNotificationsPage />} />
              <Route path="/my-profile" element={<MyProfilePage />} />
              <Route path="/risk-delay" element={<RiskDelayPage />} />
              <Route path="/root-causes" element={<RootCauseSolutionsPage />} />
              <Route path="/bottlenecks" element={<BottleneckDetectionPage />} />
              <Route path="/what-if" element={<WhatIfAnalysisPage />} />
              <Route path="/audit-logs" element={<AuditLogsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/roles" element={<RolesPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<div className="p-4 text-slate-500">Loading application...</div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/*" element={<Layout />} />
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}

export default App;
