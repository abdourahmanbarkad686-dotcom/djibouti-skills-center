import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { GlobalSearch } from '../components/GlobalSearch';
import { NotificationBell } from '../features/notifications/components/NotificationBell';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-purple-50 text-purple-700'
      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
  }`;

const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-col items-center justify-center gap-0.5 min-w-[72px] py-2 px-2 text-[10px] font-medium whitespace-nowrap transition-colors ${
    isActive ? 'text-purple-600' : 'text-gray-500'
  }`;

export function AdminLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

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
        <div className="px-4 sm:px-6 lg:px-8 flex h-16 items-center justify-between gap-4">
          {/* Logo + badge */}
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/admin" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-fuchsia-600 text-white font-bold text-lg shadow-sm">
                D
              </div>
              <span className="text-lg font-bold text-gray-900 hidden sm:inline">
                Djibouti <span className="text-purple-600">Skills</span> Center
              </span>
            </Link>
            <span className="hidden md:inline-block rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-xs font-semibold border border-red-200">
              {t('admin.badge')}
            </span>
          </div>

          {/* Search */}
          <div className="hidden md:block flex-1 max-w-md">
            <GlobalSearch />
          </div>

          {/* Right group */}
          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell />
            <LanguageSwitcher />
            {user && (
              <div className="hidden sm:flex items-center gap-2 ps-2 border-s border-gray-200">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white text-xs font-bold">
                  {initials}
                </div>
                <div className="text-end hidden lg:block">
                  <p className="text-sm font-medium text-gray-900 leading-tight">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-gray-500 leading-tight">
                    {user.email}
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
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-gray-200 bg-white min-h-[calc(100vh-4rem)] sticky top-16 self-start h-[calc(100vh-4rem)] overflow-y-auto">
          <nav className="p-4 space-y-1">
            <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Overview
            </p>
            <NavLink to="/admin" end className={navItemClass}>
              <span aria-hidden="true">📊</span> {t('admin.dashboard')}
            </NavLink>
            <NavLink to="/admin/analytics" className={navItemClass}>
              <span aria-hidden="true">📈</span>
              {t('admin.analytics', { defaultValue: 'Analytics' })}
            </NavLink>

            <p className="px-3 pb-2 pt-4 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Content
            </p>
            <NavLink to="/admin/courses/pending" className={navItemClass}>
              <span aria-hidden="true">⏳</span> {t('admin.pendingCourses')}
            </NavLink>
            <NavLink to="/admin/reviews" className={navItemClass}>
              <span aria-hidden="true">⭐</span> {t('admin.reviews')}
            </NavLink>
            <NavLink to="/admin/certificates" className={navItemClass}>
              <span aria-hidden="true">🏆</span> {t('admin.certificates')}
            </NavLink>
            <NavLink to="/admin/categories" className={navItemClass}>
              <span aria-hidden="true">🏷️</span> {t('admin.categories')}
            </NavLink>
            <NavLink to="/admin/skills" className={navItemClass}>
              <span aria-hidden="true">🎯</span> {t('admin.skills')}
            </NavLink>

            <p className="px-3 pb-2 pt-4 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Users &amp; system
            </p>
            <NavLink to="/admin/users" className={navItemClass}>
              <span aria-hidden="true">👥</span> {t('admin.users')}
            </NavLink>
            <NavLink to="/admin/companies" className={navItemClass}>
              <span aria-hidden="true">🏢</span> {t('admin.companies')}
            </NavLink>
            <NavLink to="/admin/audit-logs" className={navItemClass}>
              <span aria-hidden="true">📋</span> {t('admin.auditLog')}
            </NavLink>
          </nav>
        </aside>

        {/* Mobile bottom strip */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30 overflow-x-auto shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
          <div className="flex">
            <NavLink to="/admin" end className={mobileNavClass}>
              <span className="text-lg leading-none">📊</span>
              {t('admin.shortDashboard')}
            </NavLink>
            <NavLink to="/admin/courses/pending" className={mobileNavClass}>
              <span className="text-lg leading-none">⏳</span>
              {t('admin.shortPending')}
            </NavLink>
            <NavLink to="/admin/companies" className={mobileNavClass}>
              <span className="text-lg leading-none">🏢</span>
              {t('admin.shortCompanies')}
            </NavLink>
            <NavLink to="/admin/users" className={mobileNavClass}>
              <span className="text-lg leading-none">👥</span>
              {t('admin.shortUsers')}
            </NavLink>
            <NavLink to="/admin/certificates" className={mobileNavClass}>
              <span className="text-lg leading-none">🏆</span>
              {t('admin.shortCerts')}
            </NavLink>
            <NavLink to="/admin/reviews" className={mobileNavClass}>
              <span className="text-lg leading-none">⭐</span>
              {t('admin.shortReviews')}
            </NavLink>
            <NavLink to="/admin/categories" className={mobileNavClass}>
              <span className="text-lg leading-none">🏷️</span>
              {t('admin.shortCategories')}
            </NavLink>
            <NavLink to="/admin/skills" className={mobileNavClass}>
              <span className="text-lg leading-none">🎯</span>
              {t('admin.shortSkills')}
            </NavLink>
            <NavLink to="/admin/audit-logs" className={mobileNavClass}>
              <span className="text-lg leading-none">📋</span>
              {t('admin.shortLog')}
            </NavLink>
            <NavLink to="/admin/analytics" className={mobileNavClass}>
              <span className="text-lg leading-none">📈</span>
              {t('admin.shortAnalytics', { defaultValue: 'Stats' })}
            </NavLink>
          </div>
        </div>

        {/* Main */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}