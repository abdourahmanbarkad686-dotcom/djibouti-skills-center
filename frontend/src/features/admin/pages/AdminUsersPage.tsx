import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import { useDebounce } from '../../../hooks/useDebounce';
import { useAuthStore } from '../../../store/authStore';
import type { AdminUser, ApiError, Role } from '../../../types';
import axios from 'axios';

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-800',
  SUSPENDED: 'bg-red-100 text-red-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
};

const ROLE_KEYS: Record<Role, string> = {
  STUDENT: 'roleStudent',
  TEACHER: 'roleTeacher',
  ADMIN: 'roleAdmin',
  INSTITUTE: 'roleInstitute',
  COMPANY: 'roleCompany',
};

const STATUS_KEYS: Record<string, string> = {
  ACTIVE: 'statusActive',
  SUSPENDED: 'statusSuspended',
  PENDING: 'statusPending',
};

export function AdminUsersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const [q, setQ] = useState('');
  const [role, setRole] = useState<'' | Role>('');
  const [status, setStatus] = useState<'' | 'ACTIVE' | 'SUSPENDED' | 'PENDING'>('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debouncedQ = useDebounce(q, 400);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-users', debouncedQ, role, status, page],
    queryFn: () =>
      adminApi.listUsers({
        q: debouncedQ || undefined,
        role: role || undefined,
        status: status || undefined,
        page,
        limit: 20,
      }),
  });

  function onFilterChange<T>(setter: (v: T) => void) {
    return (v: T) => { setter(v); setPage(1); };
  }

  async function toggleStatus(user: AdminUser) {
    const targetStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const prompt = targetStatus === 'SUSPENDED'
      ? t('admin.usersPage.suspendConfirm', { name: user.fullName })
      : t('admin.usersPage.reactivateConfirm', { name: user.fullName });
    if (!confirm(prompt)) return;

    setError(null);
    setBusyId(user.id);
    try {
      await adminApi.updateUserStatus(user.id, targetStatus);
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.usersPage.failedToLoad'));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.usersPage.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('admin.usersPage.subtitle')}</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          type="text"
          value={q}
          onChange={(e) => onFilterChange(setQ)(e.target.value)}
          placeholder={t('admin.usersPage.searchPlaceholder')}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <select
          value={role}
          onChange={(e) => onFilterChange(setRole)(e.target.value as '' | Role)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">{t('admin.usersPage.allRoles')}</option>
          <option value="STUDENT">{t('admin.usersPage.roleStudent')}</option>
          <option value="TEACHER">{t('admin.usersPage.roleTeacher')}</option>
          <option value="ADMIN">{t('admin.usersPage.roleAdmin')}</option>
          <option value="INSTITUTE">{t('admin.usersPage.roleInstitute')}</option>
          <option value="COMPANY">{t('admin.usersPage.roleCompany')}</option>
        </select>
        <select
          value={status}
          onChange={(e) => onFilterChange(setStatus)(e.target.value as '' | 'ACTIVE' | 'SUSPENDED' | 'PENDING')}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">{t('admin.usersPage.allStatuses')}</option>
          <option value="ACTIVE">{t('admin.usersPage.statusActive')}</option>
          <option value="SUSPENDED">{t('admin.usersPage.statusSuspended')}</option>
          <option value="PENDING">{t('admin.usersPage.statusPending')}</option>
        </select>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.usersPage.failedToLoad')}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">{t('admin.usersPage.noResults')}</p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.usersPage.user')}</th>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.usersPage.role')}</th>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.usersPage.status')}</th>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3 hidden md:table-cell">{t('admin.usersPage.activity')}</th>
                    <th className="text-end text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.usersPage.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const isAdmin = u.role === 'ADMIN';
                    const busy = busyId === u.id;
                    const canToggle = !isSelf && !isAdmin;

                    return (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-medium shrink-0">
                              {u.fullName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {u.fullName}
                                {isSelf && <span className="ms-2 text-xs text-gray-400">{t('admin.usersPage.you')}</span>}
                              </p>
                              <p className="text-xs text-gray-500 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs text-gray-700">{t(`admin.usersPage.${ROLE_KEYS[u.role]}`)}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[u.status]}`}>
                            {t(`admin.usersPage.${STATUS_KEYS[u.status]}`)}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-xs text-gray-500">
                            {u.enrollmentCount > 0 && t('admin.usersPage.enrolled', { count: u.enrollmentCount })}
                            {u.enrollmentCount > 0 && u.courseCount > 0 && ' · '}
                            {u.courseCount > 0 && t('admin.usersPage.courses', { count: u.courseCount })}
                            {u.enrollmentCount === 0 && u.courseCount === 0 && '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">
                          {canToggle ? (
                            <button
                              onClick={() => toggleStatus(u)}
                              disabled={busy}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                                u.status === 'ACTIVE'
                                  ? 'border-red-300 text-red-600 hover:bg-red-50'
                                  : 'border-green-300 text-green-700 hover:bg-green-50'
                              }`}
                            >
                              {busy
                                ? t('common.loading')
                                : u.status === 'ACTIVE'
                                  ? t('admin.usersPage.suspend')
                                  : t('admin.usersPage.reactivate')}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {t('admin.usersPage.showing', {
                  from: (data.meta.page - 1) * data.meta.limit + 1,
                  to: Math.min(data.meta.page * data.meta.limit, data.meta.total),
                  total: data.meta.total,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={data.meta.page === 1}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.previous')}
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                  disabled={data.meta.page === data.meta.totalPages}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.next')}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}