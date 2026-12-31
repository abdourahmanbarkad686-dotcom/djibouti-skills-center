import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { companyApi } from '../services/apiClient';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { GlobalSearch } from '../components/GlobalSearch';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-sky-50 text-sky-700'
      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
  }`;

const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
  `flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
    isActive ? 'text-sky-600' : 'text-gray-500'
  }`;

export function CompanyLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const { data: company } = useQuery({
    queryKey: ['my-company'],
    queryFn: () => companyApi.getMyCompany(),
  });

  const isVerified = !!company?.verifiedAt;
  const hasProfile = !!company;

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
            <Link to="/company" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-indigo-600 text-white font-bold text-lg shadow-sm">
                D
              </div>
              <span className="text-lg font-bold text-gray-900 hidden sm:inline">
                Djibouti <span className="text-sky-600">Skills</span> Center
              </span>
            </Link>
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-sky-100 text-sky-700 px-2 py-0.5 text-xs font-semibold border border-sky-200">
              🏢 {t('company.badge')}
              {isVerified && (
                <span
                  className="ms-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"
                  title="Verified employer"
                />
              )}
            </span>
          </div>

          {/* Search */}
          <div className="hidden md:block flex-1 max-w-md">
            <GlobalSearch />
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            {user && (
              <div className="hidden sm:flex items-center gap-2 ps-2 border-s border-gray-200">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-500 text-white text-xs font-bold">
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
            <NavLink to="/company" end className={navItemClass}>
              <span aria-hidden="true">📊</span> {t('company.dashboard')}
            </NavLink>
            <NavLink to="/company/profile" className={navItemClass}>
              <span aria-hidden="true">🏢</span> {t('company.profile')}
            </NavLink>

            <p className="px-3 pb-2 pt-4 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Hiring
            </p>
            <NavLink to="/company/jobs" end className={navItemClass}>
              <span aria-hidden="true">💼</span> {t('company.jobs')}
            </NavLink>
            <NavLink to="/company/jobs/new" className={navItemClass}>
              <span aria-hidden="true">➕</span> {t('company.postJob')}
            </NavLink>
          </nav>

          {/* Status banners */}
          {!hasProfile && (
            <div className="mx-4 mt-4 rounded-lg bg-yellow-50 border border-yellow-200 p-3">
              <p className="text-xs font-semibold text-yellow-900">
                {t('company.setupRequired')}
              </p>
              <Link
                to="/company/profile"
                className="mt-2 inline-block text-xs font-medium text-yellow-800 hover:underline"
              >
                {t('company.setupProfile')} →
              </Link>
            </div>
          )}

          {hasProfile && !isVerified && !company.rejectionReason && (
            <div className="mx-4 mt-4 rounded-lg bg-sky-50 border border-sky-200 p-3">
              <p className="text-xs font-semibold text-sky-900">
                ⏳ {t('company.awaitingVerification')}
              </p>
              <p className="mt-1 text-xs text-sky-700">
                {t('company.awaitingVerificationDesc')}
              </p>
            </div>
          )}

          {company?.rejectionReason && (
            <div className="mx-4 mt-4 rounded-lg bg-red-50 border border-red-200 p-3">
              <p className="text-xs font-semibold text-red-900">
                ⚠️ {t('company.rejected')}
              </p>
              <p className="mt-1 text-xs text-red-700">{company.rejectionReason}</p>
            </div>
          )}
        </aside>

        {/* Mobile bottom nav */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
          <div className="flex">
            <NavLink to="/company" end className={mobileNavClass}>
              <span className="text-lg leading-none">📊</span>
              {t('company.dashboard')}
            </NavLink>
            <NavLink to="/company/profile" className={mobileNavClass}>
              <span className="text-lg leading-none">🏢</span>
              {t('company.profile')}
            </NavLink>
            <NavLink to="/company/jobs" end className={mobileNavClass}>
              <span className="text-lg leading-none">💼</span>
              {t('company.jobs')}
            </NavLink>
            <NavLink to="/company/jobs/new" className={mobileNavClass}>
              <span className="text-lg leading-none">➕</span>
              {t('company.postJob')}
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