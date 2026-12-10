import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { companyApi } from '../../../services/apiClient';
import type { ApplicationStatus } from '../../../types';

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  REVIEWED: 'bg-blue-100 text-blue-800',
  SHORTLISTED: 'bg-green-100 text-green-800',
  ACCEPTED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
  WITHDRAWN: 'bg-slate-100 text-slate-700',
};

export function CompanyJobDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const { data: apps, isLoading } = useQuery({
    queryKey: ['job-applications', id],
    queryFn: () => companyApi.listJobApplications(id!),
    enabled: !!id,
  });

  const { data: jobs } = useQuery({
    queryKey: ['company-jobs'],
    queryFn: () => companyApi.listMyJobs(),
  });

  const job = jobs?.find((j) => j.id === id);

  async function updateStatus(
    appId: string,
    status: ApplicationStatus,
    companyNote?: string,
  ) {
    await companyApi.updateApplicationStatus(appId, { status, companyNote });
    await queryClient.invalidateQueries({ queryKey: ['job-applications', id] });
    await queryClient.invalidateQueries({ queryKey: ['company-jobs'] });
    setExpandedId(null);
    setNote('');
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {job?.title ?? t('company.applicants')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {apps?.length ?? 0} {t('company.applicationsCount')}
        </p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      )}

      {apps && apps.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">{t('company.noApplicationsYet')}</p>
        </div>
      )}

      <div className="space-y-3">
        {apps?.map((app) => {
          const isExpanded = expandedId === app.id;
          return (
            <div
              key={app.id}
              className="rounded-2xl border border-gray-200 bg-white overflow-hidden"
            >
              <div className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[app.status]}`}
                      >
                        {t(`careers.status_${app.status}`)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {t('company.appliedOn', {
                          date: new Date(app.appliedAt).toLocaleDateString(i18n.language, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          }),
                        })}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">
                      {app.candidate.fullName}
                    </h3>
                    <p className="text-sm text-gray-600">{app.candidate.email}</p>

                    {app.candidate.skills.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {app.candidate.skills.map((s) => (
                          <span
                            key={s.id}
                            className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-xs"
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    )}

                    {app.candidate.certificates.length > 0 && (
                      <p className="mt-2 text-xs text-green-700">
                        🏆 {app.candidate.certificates.length}{' '}
                        {t('company.verifiedCertificates')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setExpandedId(isExpanded ? null : app.id);
                        setNote(app.companyNote ?? '');
                      }}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      {isExpanded ? t('company.hideCover') : t('company.viewCover')}
                    </button>
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-4">
                  {app.coverLetter && (
                    <div>
                      <h4 className="text-xs font-medium text-gray-700 mb-1">
                        {t('careers.coverLetter')}
                      </h4>
                      <p className="text-sm text-gray-700 whitespace-pre-line">
                        {app.coverLetter}
                      </p>
                    </div>
                  )}

                  {app.cvUrl && (
                    <div>
                      <h4 className="text-xs font-medium text-gray-700 mb-1">
                        {t('careers.cvUrl')}
                      </h4>
                      <a
                        href={app.cvUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline break-all"
                      >
                        {app.cvUrl}
                      </a>
                    </div>
                  )}

                  {app.candidate.certificates.length > 0 && (
                    <div>
                      <h4 className="text-xs font-medium text-gray-700 mb-1">
                        {t('company.certificates')}
                      </h4>
                      <ul className="text-sm text-gray-700 space-y-1">
                        {app.candidate.certificates.map((c) => (
                          <li key={c.id}>
                            <a
                              href={`/verify-certificate/${c.number}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline"
                            >
                              {c.number} — {c.courseTitle}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      {t('company.internalNote')}
                    </label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      placeholder={t('company.internalNotePlaceholder')}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => updateStatus(app.id, 'REVIEWED', note || undefined)}
                      className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                    >
                      {t('careers.status_REVIEWED')}
                    </button>
                    <button
                      onClick={() => updateStatus(app.id, 'SHORTLISTED', note || undefined)}
                      className="rounded-lg border border-green-300 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50"
                    >
                      {t('careers.status_SHORTLISTED')}
                    </button>
                    <button
                      onClick={() => updateStatus(app.id, 'ACCEPTED', note || undefined)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      {t('careers.status_ACCEPTED')}
                    </button>
                    <button
                      onClick={() => updateStatus(app.id, 'REJECTED', note || undefined)}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    >
                      {t('careers.status_REJECTED')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}