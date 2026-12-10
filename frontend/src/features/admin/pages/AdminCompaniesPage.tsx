import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminCompanyApi } from '../../../services/apiClient';
import type { AdminCompanyListItem, ApiError } from '../../../types';
import axios from 'axios';

type FilterTab = 'all' | 'pending' | 'verified';

export function AdminCompaniesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<FilterTab>('pending');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-companies', tab],
    queryFn: () =>
      adminCompanyApi.list({
        verified: tab === 'pending' ? 'false' : tab === 'verified' ? 'true' : undefined,
        page: 1,
        limit: 100,
      }),
  });

  const items = data?.items ?? [];

  function formatRelative(iso: string): string {
    const ms = Date.now() - new Date(iso).getTime();
    const hours = Math.floor(ms / (1000 * 60 * 60));
    if (hours < 1) return t('admin.companiesPage.justNow');
    if (hours < 24) return t('admin.companiesPage.hoursAgo', { count: hours });
    return t('admin.companiesPage.daysAgo', { count: Math.floor(hours / 24) });
  }

  async function handleVerify(company: AdminCompanyListItem) {
    if (!confirm(t('admin.companiesPage.confirmVerify', { name: company.name }))) return;
    setError(null);
    setBusyId(company.id);
    try {
      await adminCompanyApi.verify(company.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.companiesPage.failedToVerify'));
      }
    } finally { setBusyId(null); }
  }

  async function submitReject(company: AdminCompanyListItem) {
    if (rejectReason.trim().length < 10) {
      setError(t('admin.companiesPage.errorReasonTooShort'));
      return;
    }
    setError(null);
    setBusyId(company.id);
    try {
      await adminCompanyApi.reject(company.id, rejectReason.trim());
      await queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setRejectingId(null);
      setRejectReason('');
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.companiesPage.failedToReject'));
      }
    } finally { setBusyId(null); }
  }

  const tabLabels: Record<FilterTab, string> = {
    pending: t('admin.companiesPage.tabPending'),
    verified: t('admin.companiesPage.tabVerified'),
    all: t('admin.companiesPage.tabAll'),
  };

  const emptyTitle =
    tab === 'pending'
      ? t('admin.companiesPage.allCaughtUp')
      : tab === 'verified'
        ? t('admin.companiesPage.noVerified')
        : t('admin.companiesPage.noAll');

  const emptyDesc =
    tab === 'pending' ? t('admin.companiesPage.noPending') : t('admin.companiesPage.noDataDesc');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.companiesPage.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('admin.companiesPage.subtitle')}</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="border-b border-gray-200">
        <nav className="flex gap-4 -mb-px">
          {(['pending', 'verified', 'all'] as const).map((tKey) => (
            <button
              key={tKey}
              onClick={() => { setTab(tKey); setExpandedId(null); setRejectingId(null); }}
              className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                tab === tKey
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tabLabels[tKey]}
            </button>
          ))}
        </nav>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.companiesPage.failedToLoad')}
        </div>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-gray-900">{emptyTitle}</h2>
          <p className="mt-1 text-sm text-gray-600">{emptyDesc}</p>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((company) => {
            const isVerified = !!company.verifiedAt;
            const isRejected = !company.verifiedAt && !!company.rejectionReason;
            const isExpanded = expandedId === company.id;
            const isRejecting = rejectingId === company.id;
            const busy = busyId === company.id;
            const jobsLabel = company.jobCount === 1
              ? t('admin.companiesPage.jobs', { count: company.jobCount })
              : t('admin.companiesPage.jobs_plural', { count: company.jobCount });

            return (
              <div key={company.id} className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                <div className="p-5">
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          isVerified ? 'bg-green-100 text-green-800' :
                          isRejected ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {isVerified ? t('admin.companiesPage.verifiedBadge') :
                           isRejected ? t('admin.companiesPage.rejectedBadge') :
                           t('admin.companiesPage.pendingBadge')}
                        </span>
                        {company.industry && (
                          <span className="text-xs text-gray-500">{company.industry}</span>
                        )}
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-500">{jobsLabel}</span>
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-500">
                          {t('admin.companiesPage.registeredAgo', { time: formatRelative(company.createdAt) })}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-gray-900">{company.name}</h3>
                      <p className="mt-1 text-sm text-gray-600">
                        {t('admin.companiesPage.owner')}:{' '}
                        <strong className="text-gray-800">{company.owner.fullName}</strong> ({company.owner.email})
                      </p>

                      {isRejected && company.rejectionReason && (
                        <div className="mt-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                          <strong>{t('admin.companiesPage.rejectedReasonLabel')}</strong>{' '}
                          {company.rejectionReason}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 md:flex-col md:w-40 shrink-0">
                      <button
                        onClick={() => { setExpandedId(isExpanded ? null : company.id); setRejectingId(null); }}
                        className="flex-1 md:flex-none text-center rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        {isExpanded ? t('admin.companiesPage.hideDetails') : t('admin.companiesPage.viewDetails')}
                      </button>

                      {!isVerified && !isRejecting && (
                        <button
                          onClick={() => handleVerify(company)}
                          disabled={busy}
                          className="flex-1 md:flex-none rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {busy ? t('admin.companiesPage.verifying') : (isRejected ? t('admin.companiesPage.reverify') : t('admin.companiesPage.verify'))}
                        </button>
                      )}

                      {!isVerified && (
                        <button
                          onClick={() => { setRejectingId(isRejecting ? null : company.id); setRejectReason(''); }}
                          disabled={busy}
                          className="flex-1 md:flex-none rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {isRejecting ? t('admin.companiesPage.cancel') : (isRejected ? t('admin.companiesPage.updateRejection') : t('admin.companiesPage.reject'))}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 bg-gray-50 px-5 py-4 space-y-3">
                    {company.description && (
                      <div>
                        <h4 className="text-xs font-medium text-gray-700 mb-1">{t('admin.companiesPage.description')}</h4>
                        <p className="text-sm text-gray-700">{company.description}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      {company.location && (
                        <div>
                          <p className="text-xs text-gray-500">{t('admin.companiesPage.location')}</p>
                          <p className="text-gray-800">{company.location}</p>
                        </div>
                      )}
                      {company.website && (
                        <div>
                          <p className="text-xs text-gray-500">{t('admin.companiesPage.website')}</p>
                          <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">
                            {company.website}
                          </a>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-gray-500">{t('admin.companiesPage.slug')}</p>
                        <code className="text-xs text-gray-700">/{company.slug}</code>
                      </div>
                    </div>
                  </div>
                )}

                {isRejecting && (
                  <div className="border-t border-gray-100 bg-red-50 px-5 py-4">
                    <label htmlFor={`reject-${company.id}`} className="block text-sm font-medium text-red-900 mb-1">
                      {t('admin.companiesPage.reasonLabel')}
                    </label>
                    <textarea
                      id={`reject-${company.id}`}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={3}
                      placeholder={t('admin.companiesPage.reasonPlaceholder')}
                      className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm bg-white"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        onClick={() => { setRejectingId(null); setRejectReason(''); }}
                        disabled={busy}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 bg-white"
                      >
                        {t('admin.companiesPage.cancel')}
                      </button>
                      <button
                        onClick={() => submitReject(company)}
                        disabled={busy}
                        className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {busy ? t('admin.companiesPage.rejecting') : t('admin.companiesPage.confirmRejection')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}