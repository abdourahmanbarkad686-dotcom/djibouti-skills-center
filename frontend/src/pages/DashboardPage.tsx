import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { StudentDashboard } from '../features/student/pages/StudentDashboard';

/**
 * /dashboard route entry.
 *
 * Historically this was a Phase-4 placeholder. Now it renders the beautified
 * StudentDashboard for students, and redirects other roles to their own
 * dashboard so they don't get stuck in the wrong place if they hit /dashboard
 * via a stale link or bookmark.
 */
export function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === 'TEACHER') return <Navigate to="/teacher" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user?.role === 'COMPANY') return <Navigate to="/company" replace />;

  // Student (or unauthenticated — ProtectedRoute above handles redirect to /login)
  return <StudentDashboard />;
}