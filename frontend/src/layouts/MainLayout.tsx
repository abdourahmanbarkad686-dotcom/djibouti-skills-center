import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { GlobalSearch } from '../components/GlobalSearch';
import { NotificationBell } from '../features/notifications/components/NotificationBell';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
  }`;

export function MainLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link
              to={isTeacher ? '/teacher' : '/dashboard'}
              className="text-xl font-bold text-gray-900 shrink-0"
            >
              Djibouti<span className="text-blue-600">Learn</span>
            </Link>
           <div className="hidden md:block flex-1 max-w-xs">
              <GlobalSearch />
            </div>
            <nav className="hidden md:flex items-center gap-1">
                            {isStudent && (
                <>
                  <NavLink to="/dashboard" className={navLinkClass} end>
                    {t('common.dashboard')}
                  </NavLink>
                  <NavLink to="/my-courses" className={navLinkClass}>
                    {t('common.myCourses')}
                  </NavLink>
                  <NavLink to="/certificates" className={navLinkClass}>
                    {t('common.certificates')}
                  </NavLink>
                  <NavLink to="/jobs" className={navLinkClass}>
                    {t('careers.jobs')}
                  </NavLink>
                  <NavLink to="/applications" className={navLinkClass}>
                    {t('careers.applications')}
                  </NavLink>
                  <NavLink to="/skills" className={navLinkClass}>
                    {t('careers.skills')}
                  </NavLink>
                  <NavLink to="/profile" className={navLinkClass}>
                    {t('common.profile')}
                  </NavLink>
                </>
              )}
                            {isTeacher && (
                <>
                  <NavLink to="/teacher" className={navLinkClass} end>
                    {t('common.myCourses')}
                  </NavLink>
                  <NavLink to="/teacher/courses/new" className={navLinkClass}>
                    {t('common.create')}
                  </NavLink>
                  <NavLink to="/jobs" className={navLinkClass}>
                    {t('careers.jobs')}
                  </NavLink>
                </>
              )}
                            {isTeacher && (
                <>
                  <NavLink to="/teacher" className={navLinkClass} end>
                    {t('common.myCourses')}
                  </NavLink>
                  <NavLink to="/teacher/courses/new" className={navLinkClass}>
                    {t('common.create')}
                  </NavLink>
                  <NavLink to="/teacher/analytics" className={navLinkClass}>
                    {t('analytics.navLabel', { defaultValue: 'Analytics' })}
                  </NavLink>
                  <NavLink to="/jobs" className={navLinkClass}>
                    {t('careers.jobs')}
                  </NavLink>
                </>
              )}
              <NavLink to="/courses" className={navLinkClass}>
                {t('nav.browse')}
              </NavLink>
            </nav>
           <div className="flex items-center gap-3 shrink-0">
              <NotificationBell />
              </div>
            <div className="flex items-center gap-3 shrink-0">
              <LanguageSwitcher />
              {user && (
                <div className="text-end hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">{user.fullName}</p>
                  <p className="text-xs text-gray-500 capitalize">
                    {user.role.toLowerCase()}
                  </p>
                </div>
              )}
              <button
                onClick={handleLogout}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
              >
                {t('common.logOut')}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}