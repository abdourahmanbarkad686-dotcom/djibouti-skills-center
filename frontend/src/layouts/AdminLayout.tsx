import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { GlobalSearch } from '../components/GlobalSearch';
import { NotificationBell } from '../features/notifications/components/NotificationBell';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
  }`;

const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
  `flex-1 text-center py-2 px-3 text-xs ${
    isActive ? 'text-blue-600' : 'text-gray-600'
  }`;

export function AdminLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="px-4 sm:px-6 lg:px-8 flex h-16 items-center justify-between gap-4">
          {/* Logo + badge */}
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/admin" className="text-xl font-bold text-gray-900">
              Djibouti<span className="text-blue-600">Learn</span>
            </Link>
            <span className="hidden sm:inline-block rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-xs font-medium">
              {t('admin.badge')}
            </span>
          </div>

          {/* Search (hidden on mobile) */}
          <div className="hidden md:block flex-1 max-w-xs">
            <GlobalSearch />
          </div>

          {/* Right group */}
          <div className="flex items-center gap-3 shrink-0">
            <NotificationBell />
            <LanguageSwitcher />
            {user && (
              <div className="text-end hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user.fullName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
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
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-gray-200 bg-white min-h-[calc(100vh-4rem)]">
          <nav className="p-4 space-y-1">
            <NavLink to="/admin" end className={navItemClass}>
              <span aria-hidden="true">📊</span> {t('admin.dashboard')}
            </NavLink>
            <NavLink to="/admin/courses/pending" className={navItemClass}>
              <span aria-hidden="true">⏳</span> {t('admin.pendingCourses')}
            </NavLink>
            <NavLink to="/admin/companies" className={navItemClass}>
              <span aria-hidden="true">🏢</span> {t('admin.companies')}
            </NavLink>
            <NavLink to="/admin/users" className={navItemClass}>
              <span aria-hidden="true">👥</span> {t('admin.users')}
            </NavLink>
            <NavLink to="/admin/certificates" className={navItemClass}>
              <span aria-hidden="true">🏆</span> {t('admin.certificates')}
            </NavLink>
            <NavLink to="/admin/reviews" className={navItemClass}>
              <span aria-hidden="true">⭐</span> {t('admin.reviews')}
            </NavLink>
            <NavLink to="/admin/categories" className={navItemClass}>
              <span aria-hidden="true">🏷️</span> {t('admin.categories')}
            </NavLink>
            <NavLink to="/admin/skills" className={navItemClass}>
              <span aria-hidden="true">🎯</span> {t('admin.skills')}
            </NavLink>
            <NavLink to="/admin/audit-logs" className={navItemClass}>
              <span aria-hidden="true">📝</span> {t('admin.auditLog')}
            </NavLink>
                        <NavLink to="/admin/analytics" className={navItemClass}>
              <span aria-hidden="true">📈</span> {t('admin.analytics', { defaultValue: 'Analytics' })}
            </NavLink>
          </nav>
        </aside>

        {/* Mobile strip */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30 overflow-x-auto">
          <div className="flex whitespace-nowrap">
            <NavLink to="/admin" end className={mobileNavClass}>
              📊 {t('admin.shortDashboard')}
            </NavLink>
            <NavLink to="/admin/courses/pending" className={mobileNavClass}>
              ⏳ {t('admin.shortPending')}
            </NavLink>
            <NavLink to="/admin/companies" className={mobileNavClass}>
              🏢 {t('admin.shortCompanies')}
            </NavLink>
            <NavLink to="/admin/users" className={mobileNavClass}>
              👥 {t('admin.shortUsers')}
            </NavLink>
            <NavLink to="/admin/certificates" className={mobileNavClass}>
              🏆 {t('admin.shortCerts')}
            </NavLink>
            <NavLink to="/admin/reviews" className={mobileNavClass}>
              ⭐ {t('admin.shortReviews')}
            </NavLink>
            <NavLink to="/admin/categories" className={mobileNavClass}>
              🏷️ {t('admin.shortCategories')}
            </NavLink>
            <NavLink to="/admin/skills" className={mobileNavClass}>
              🎯 {t('admin.shortSkills')}
            </NavLink>
            <NavLink to="/admin/audit-logs" className={mobileNavClass}>
              📝 {t('admin.shortLog')}
            </NavLink>
                        <NavLink
              to="/admin/analytics"
              className={({ isActive }) =>
                `flex-1 text-center py-2 px-3 text-xs ${
                  isActive ? 'text-blue-600' : 'text-gray-600'
                }`
              }
            >
              📈 {t('admin.shortAnalytics', { defaultValue: 'Stats' })}
            </NavLink>
          </div>
        </div>

        {/* Main */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}