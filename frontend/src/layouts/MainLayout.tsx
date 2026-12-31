import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { GlobalSearch } from '../components/GlobalSearch';
import { NotificationBell } from '../features/notifications/components/NotificationBell';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-blue-50 text-blue-700'
      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
  }`;

const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
  `flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
    isActive ? 'text-blue-600' : 'text-gray-500'
  }`;

export function MainLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const isTeacher = user?.role === 'TEACHER';
  const isStudent = user?.role === 'STUDENT';

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?';

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-gray-50/60">
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Logo */}
            <Link
              to={isTeacher ? '/teacher' : '/dashboard'}
              className="flex items-center gap-2 shrink-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-lg shadow-sm">
                D
              </div>
              <span className="text-lg font-bold text-gray-900 hidden sm:inline">
                Djibouti <span className="text-blue-600">Skills</span> Center
              </span>
            </Link>

            {/* Search */}
            <div className="hidden md:block flex-1 max-w-md">
              <GlobalSearch />
            </div>

            {/* Desktop nav */}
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

            {/* Right controls */}
            <div className="flex items-center gap-2 shrink-0">
              <NotificationBell />
              <LanguageSwitcher />
              {user && (
                <div className="hidden sm:flex items-center gap-2 ps-2 border-s border-gray-200">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-white text-xs font-bold">
                    {initials}
                  </div>
                  <div className="text-end hidden lg:block">
                    <p className="text-sm font-medium text-gray-900 leading-tight">
                      {user.fullName}
                    </p>
                    <p className="text-xs text-gray-500 capitalize leading-tight">
                      {user.role.toLowerCase()}
                    </p>
                  </div>
                </div>
              )}
              <button
                onClick={handleLogout}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                {t('common.logOut')}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 md:pb-8 lg:px-8">
        <Outlet />
      </main>

      {/* Mobile bottom nav — restores navigation on phones */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <div className="flex">
          {isStudent && (
            <>
              <NavLink to="/dashboard" end className={mobileNavClass}>
                <span className="text-lg leading-none">🏠</span>
                {t('common.dashboard')}
              </NavLink>
              <NavLink to="/my-courses" className={mobileNavClass}>
                <span className="text-lg leading-none">📚</span>
                {t('common.myCourses')}
              </NavLink>
              <NavLink to="/courses" className={mobileNavClass}>
                <span className="text-lg leading-none">🔍</span>
                {t('nav.browse')}
              </NavLink>
              <NavLink to="/certificates" className={mobileNavClass}>
                <span className="text-lg leading-none">🏆</span>
                {t('common.certificates')}
              </NavLink>
              <NavLink to="/profile" className={mobileNavClass}>
                <span className="text-lg leading-none">👤</span>
                {t('common.profile')}
              </NavLink>
            </>
          )}
          {isTeacher && (
            <>
              <NavLink to="/teacher" end className={mobileNavClass}>
                <span className="text-lg leading-none">📚</span>
                {t('common.myCourses')}
              </NavLink>
              <NavLink to="/teacher/courses/new" className={mobileNavClass}>
                <span className="text-lg leading-none">➕</span>
                {t('common.create')}
              </NavLink>
              <NavLink to="/teacher/analytics" className={mobileNavClass}>
                <span className="text-lg leading-none">📊</span>
                {t('analytics.navLabel', { defaultValue: 'Analytics' })}
              </NavLink>
              <NavLink to="/courses" className={mobileNavClass}>
                <span className="text-lg leading-none">🔍</span>
                {t('nav.browse')}
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}