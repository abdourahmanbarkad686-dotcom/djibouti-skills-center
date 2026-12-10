import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { companyApi } from '../services/apiClient';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { GlobalSearch } from '../components/GlobalSearch';

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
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

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const isVerified = !!company?.verifiedAt;
  const hasProfile = !!company;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        
          <div className="flex items-center gap-3">
            <Link to="/company" className="text-xl font-bold text-gray-900">
              Djibouti<span className="text-blue-600">Learn</span>
            </Link>
            <span className="hidden sm:inline-block rounded-full bg-purple-100 text-purple-700 px-2 py-0.5 text-xs font-medium">
              {t('company.badge')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:block w-64">
              <GlobalSearch />
            </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            {user && (
              <div className="text-right hidden sm:block">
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
        <aside className="hidden lg:block w-64 shrink-0 border-r border-gray-200 bg-white min-h-[calc(100vh-4rem)]">
          <nav className="p-4 space-y-1">
            <NavLink to="/company" end className={navItemClass}>
              <span aria-hidden="true">📊</span> {t('company.dashboard')}
            </NavLink>
            <NavLink to="/company/profile" className={navItemClass}>
              <span aria-hidden="true">🏢</span> {t('company.profile')}
            </NavLink>
            <NavLink to="/company/jobs" end className={navItemClass}>
              <span aria-hidden="true">💼</span> {t('company.jobs')}
            </NavLink>
            <NavLink to="/company/jobs/new" className={navItemClass}>
              <span aria-hidden="true">➕</span> {t('company.postJob')}
            </NavLink>
          </nav>

          {!hasProfile && (
            <div className="mx-4 mt-4 rounded-lg bg-yellow-50 border border-yellow-200 p-3">
              <p className="text-xs font-medium text-yellow-900">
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
            <div className="mx-4 mt-4 rounded-lg bg-blue-50 border border-blue-200 p-3">
              <p className="text-xs font-medium text-blue-900">
                {t('company.awaitingVerification')}
              </p>
              <p className="mt-1 text-xs text-blue-700">
                {t('company.awaitingVerificationDesc')}
              </p>
            </div>
          )}

          {company?.rejectionReason && (
            <div className="mx-4 mt-4 rounded-lg bg-red-50 border border-red-200 p-3">
              <p className="text-xs font-medium text-red-900">
                {t('company.rejected')}
              </p>
              <p className="mt-1 text-xs text-red-700">{company.rejectionReason}</p>
            </div>
          )}
        </aside>

        <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30">
          <div className="flex">
            <NavLink
              to="/company"
              end
              className={({ isActive }) =>
                `flex-1 text-center py-2 text-xs ${
                  isActive ? 'text-blue-600' : 'text-gray-600'
                }`
              }
            >
              📊 {t('company.dashboard')}
            </NavLink>
            <NavLink
              to="/company/profile"
              className={({ isActive }) =>
                `flex-1 text-center py-2 text-xs ${
                  isActive ? 'text-blue-600' : 'text-gray-600'
                }`
              }
            >
              🏢 {t('company.profile')}
            </NavLink>
            <NavLink
              to="/company/jobs"
              end
              className={({ isActive }) =>
                `flex-1 text-center py-2 text-xs ${
                  isActive ? 'text-blue-600' : 'text-gray-600'
                }`
              }
            >
              💼 {t('company.jobs')}
            </NavLink>
            <NavLink
              to="/company/jobs/new"
              className={({ isActive }) =>
                `flex-1 text-center py-2 text-xs ${
                  isActive ? 'text-blue-600' : 'text-gray-600'
                }`
              }
            >
              ➕ {t('company.postJob')}
            </NavLink>
          </div>
        </div>

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8 pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}