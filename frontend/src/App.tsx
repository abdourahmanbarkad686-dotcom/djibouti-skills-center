import { Suspense, useEffect } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  Link,
  Outlet,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { LoadingFallback } from './app/LoadingFallback';
import { lazyPage } from './app/lazyPage';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';

// ---------- Public ----------
const HomePage = lazyPage(
  () => import('./pages/HomePage'),
  'HomePage',
);
const LoginPage = lazyPage(
  () => import('./features/auth/pages/LoginPage'),
  'LoginPage',
);
const RegisterPage = lazyPage(
  () => import('./features/auth/pages/RegisterPage'),
  'RegisterPage',
);

// ---------- Catalog ----------
const CatalogPage = lazyPage(
  () => import('./features/courses/pages/CatalogPage'),
  'CatalogPage',
);
const CourseDetailPage = lazyPage(
  () => import('./features/courses/pages/CourseDetailPage'),
  'CourseDetailPage',
);

// ---------- Student ----------
const StudentDashboard = lazyPage(
  () => import('./features/student/pages/StudentDashboard'),
  'StudentDashboard',
);
const MyCoursesPage = lazyPage(
  () => import('./features/student/pages/MyCoursesPage'),
  'MyCoursesPage',
);
const ProfilePage = lazyPage(
  () => import('./features/student/pages/ProfilePage'),
  'ProfilePage',
);

// ---------- Learning ----------
const LearningPage = lazyPage(
  () => import('./features/learning/pages/LearningPage'),
  'LearningPage',
);

// ---------- Certificates ----------
const CertificatesListPage = lazyPage(
  () => import('./features/certificates/pages/CertificatesListPage'),
  'CertificatesListPage',
);
const CertificateDetailPage = lazyPage(
  () => import('./features/certificates/pages/CertificateDetailPage'),
  'CertificateDetailPage',
);
const VerifyCertificatePage = lazyPage(
  () => import('./features/certificates/pages/VerifyCertificatePage'),
  'VerifyCertificatePage',
);

// ---------- Career ----------
const JobsCatalogPage = lazyPage(
  () => import('./features/career/pages/JobsCatalogPage'),
  'JobsCatalogPage',
);
const JobDetailPage = lazyPage(
  () => import('./features/career/pages/JobDetailPage'),
  'JobDetailPage',
);
const MyApplicationsPage = lazyPage(
  () => import('./features/career/pages/MyApplicationsPage'),
  'MyApplicationsPage',
);
const MySkillsPage = lazyPage(
  () => import('./features/career/pages/MySkillsPage'),
  'MySkillsPage',
);

// ---------- Notifications ----------
const NotificationsPage = lazyPage(
  () => import('./features/notifications/pages/NotificationsPage'),
  'NotificationsPage',
);

// ---------- Teacher ----------
const TeacherDashboardPage = lazyPage(
  () => import('./features/teacher/pages/TeacherDashboardPage'),
  'TeacherDashboardPage',
);
const CourseFormPage = lazyPage(
  () => import('./features/teacher/pages/CourseFormPage'),
  'CourseFormPage',
);
const CourseBuilderPage = lazyPage(
  () => import('./features/teacher/pages/CourseBuilderPage'),
  'CourseBuilderPage',
);
const TeacherAnalyticsPage = lazyPage(
  () => import('./features/analytics/pages/TeacherAnalyticsPage'),
  'TeacherAnalyticsPage',
);
const TeacherCourseAnalyticsPage = lazyPage(
  () => import('./features/analytics/pages/TeacherCourseAnalyticsPage'),
  'TeacherCourseAnalyticsPage',
);

// ---------- Company ----------
const CompanyDashboardPage = lazyPage(
  () => import('./features/company/pages/CompanyDashboardPage'),
  'CompanyDashboardPage',
);
const CompanyProfilePage = lazyPage(
  () => import('./features/company/pages/CompanyProfilePage'),
  'CompanyProfilePage',
);
const CompanyJobsPage = lazyPage(
  () => import('./features/company/pages/CompanyJobsPage'),
  'CompanyJobsPage',
);
const CompanyJobFormPage = lazyPage(
  () => import('./features/company/pages/CompanyJobFormPage'),
  'CompanyJobFormPage',
);
const CompanyJobDetailPage = lazyPage(
  () => import('./features/company/pages/CompanyJobDetailPage'),
  'CompanyJobDetailPage',
);

// ---------- Admin ----------
const AdminDashboardPage = lazyPage(
  () => import('./features/admin/pages/AdminDashboardPage'),
  'AdminDashboardPage',
);
const AdminPendingCoursesPage = lazyPage(
  () => import('./features/admin/pages/AdminPendingCoursesPage'),
  'AdminPendingCoursesPage',
);
const AdminCourseReviewPage = lazyPage(
  () => import('./features/admin/pages/AdminCourseReviewPage'),
  'AdminCourseReviewPage',
);
const AdminCompaniesPage = lazyPage(
  () => import('./features/admin/pages/AdminCompaniesPage'),
  'AdminCompaniesPage',
);
const AdminUsersPage = lazyPage(
  () => import('./features/admin/pages/AdminUsersPage'),
  'AdminUsersPage',
);
const AdminCertificatesPage = lazyPage(
  () => import('./features/admin/pages/AdminCertificatesPage'),
  'AdminCertificatesPage',
);
const AdminCategoriesPage = lazyPage(
  () => import('./features/admin/pages/AdminCategoriesPage'),
  'AdminCategoriesPage',
);
const AdminSkillsPage = lazyPage(
  () => import('./features/admin/pages/AdminSkillsPage'),
  'AdminSkillsPage',
);
const AdminAuditLogPage = lazyPage(
  () => import('./features/admin/pages/AdminAuditLogPage'),
  'AdminAuditLogPage',
);
const AdminReviewsPage = lazyPage(
  () => import('./features/admin/pages/AdminReviewsPage'),
  'AdminReviewsPage',
);
const AdminAnalyticsPage = lazyPage(
  () => import('./features/analytics/pages/AdminAnalyticsPage'),
  'AdminAnalyticsPage',
);

// ---------- Layouts ----------
const AdminLayout = lazyPage(
  () => import('./layouts/AdminLayout'),
  'AdminLayout',
);
const CompanyLayout = lazyPage(
  () => import('./layouts/CompanyLayout'),
  'CompanyLayout',
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrating = useAuthStore((s) => s.isHydrating);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (isHydrating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">Loading Djibouti Skills Center...</p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
           {/* ---------- Public (no navbar) ---------- */}
<Route path="/login" element={<LoginPage />} />
<Route path="/register" element={<RegisterPage />} />
<Route path="/verify-certificate/:number" element={<VerifyCertificatePage />} />
<Route path="/verify-certificate" element={<VerifyCertificatePage />} />

{/* ---------- Public (with navbar) ---------- */}
<Route element={<PublicWithNav />}>
  <Route path="/" element={<HomePage />} />
  <Route path="/courses" element={<CatalogPage />} />
  <Route path="/courses/:slug" element={<CourseDetailPage />} />
  <Route path="/jobs" element={<JobsCatalogPage />} />
  <Route path="/jobs/:id" element={<JobDetailPage />} />
</Route>

            {/* ---------- Public catalog ---------- */}
            <Route element={<PublicWithNav />}>
              <Route path="/courses" element={<CatalogPage />} />
              <Route path="/courses/:slug" element={<CourseDetailPage />} />
              <Route path="/jobs" element={<JobsCatalogPage />} />
              <Route path="/jobs/:id" element={<JobDetailPage />} />
            </Route>

            {/* ---------- Student ---------- */}
            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardRouter />} />
              <Route path="/my-courses" element={<MyCoursesPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/certificates" element={<CertificatesListPage />} />
              <Route path="/certificates/:id" element={<CertificateDetailPage />} />
              <Route path="/applications" element={<MyApplicationsPage />} />
              <Route path="/skills" element={<MySkillsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* ---------- Teacher ---------- */}
            <Route
              element={
                <ProtectedRoute roles={['TEACHER']}>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/teacher" element={<TeacherDashboardPage />} />
              <Route path="/teacher/courses/new" element={<CourseFormPage />} />
              <Route path="/teacher/courses/:id/edit" element={<CourseFormPage />} />
              <Route path="/teacher/courses/:id/build" element={<CourseBuilderPage />} />
              <Route path="/teacher/analytics" element={<TeacherAnalyticsPage />} />
              <Route
                path="/teacher/analytics/courses/:id"
                element={<TeacherCourseAnalyticsPage />}
              />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* ---------- Learning ---------- */}
            <Route
              path="/learn/:courseSlug"
              element={
                <ProtectedRoute roles={['STUDENT']}>
                  <LearningPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learn/:courseSlug/:lessonId"
              element={
                <ProtectedRoute roles={['STUDENT']}>
                  <LearningPage />
                </ProtectedRoute>
              }
            />

            {/* ---------- Company ---------- */}
            <Route
              element={
                <ProtectedRoute roles={['COMPANY']}>
                  <CompanyLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/company" element={<CompanyDashboardPage />} />
              <Route path="/company/profile" element={<CompanyProfilePage />} />
              <Route path="/company/jobs" element={<CompanyJobsPage />} />
              <Route path="/company/jobs/new" element={<CompanyJobFormPage />} />
              <Route path="/company/jobs/:id" element={<CompanyJobDetailPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* ---------- Admin ---------- */}
            <Route
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/courses/pending" element={<AdminPendingCoursesPage />} />
              <Route path="/admin/courses/:id" element={<AdminCourseReviewPage />} />
              <Route path="/admin/companies" element={<AdminCompaniesPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/certificates" element={<AdminCertificatesPage />} />
              <Route path="/admin/categories" element={<AdminCategoriesPage />} />
              <Route path="/admin/skills" element={<AdminSkillsPage />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogPage />} />
              <Route path="/admin/reviews" element={<AdminReviewsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* ---------- Fallback ---------- */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>

        {/* Global install prompt — renders on every page */}
        <PwaInstallPrompt />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function DashboardRouter() {
  const user = useAuthStore((s) => s.user);
  if (user?.role === 'TEACHER') return <Navigate to="/teacher" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user?.role === 'COMPANY') return <Navigate to="/company" replace />;
  return <StudentDashboard />;
}

function PublicWithNav() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link to="/" className="text-xl font-bold text-gray-900 shrink-0">
  Djibouti <span className="text-blue-600">Skills</span> Center
</Link>
            <nav className="flex items-center gap-3">
              <Link
                to="/courses"
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Courses
              </Link>
              <Link
                to="/jobs"
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Jobs
              </Link>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

export default App;