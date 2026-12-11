import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CreateTaskPage } from './pages/CreateTaskPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { ProjectsListPage } from './pages/ProjectsListPage';
import { RegisterPage } from './pages/RegisterPage';
import { TaskDetailsPage } from './pages/TaskDetailsPage';
import { TasksListPage } from './pages/TasksListPage';
import { UsersManagementPage } from './pages/UsersManagementPage';

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === 'ADMIN' ? '/dashboard' : '/my-tasks'} replace />;
}

export default function App() {
  const basename = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') || '/';

  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter basename={basename}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Authenticated Routes (ADMIN & USER) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/projects" element={<ProjectsListPage />} />
                <Route path="/projects/:id" element={<ProjectDetailsPage />} />
                <Route path="/tasks/:id" element={<TaskDetailsPage />} />

                {/* USER Workspace */}
                <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
                  <Route path="/my-tasks" element={<MyTasksPage />} />
                </Route>

                {/* ADMIN Workspace */}
                <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                  <Route path="/dashboard" element={<AdminDashboardPage />} />
                  <Route path="/tasks" element={<TasksListPage />} />
                  <Route path="/tasks/new" element={<CreateTaskPage />} />
                  <Route path="/users" element={<UsersManagementPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
