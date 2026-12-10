import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { careerApi, studentCareerApi } from '../../../services/apiClient';
import { useAuthStore } from '../../../store/authStore';
import type { ApiError } from '../../../types';
import axios from 'axios';

function formatSalary(min: number | null, max: number | null, currency: string | null) {
  if (min == null && max == null) return null;
  const cur = currency ?? '';
  if (min != null && max != null)
    return `${cur} ${min.toLocaleString()} – ${max.toLocaleString()}`;
  if (min != null) return `${cur} ${min.toLocaleString()}+`;
  return `Up to ${cur} ${max!.toLocaleString()}`;
}

export function JobDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [showApply, setShowApply] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: job, isLoading, isError } = useQuery({
    queryKey: ['job', id],
    queryFn: () => careerApi.getJob(id!),
    enabled: !!id,
  });

  const { data: myApplications } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => studentCareerApi.listMyApplications(),
    enabled: isAuthenticated && user?.role === 'STUDENT',
  });

  const alreadyApplied = myApplications?.some((a) => a.job.id === id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (coverLetter.trim().length < 30) {
      setError(t('careers.coverLetterTooShort'));
      return;
    }
    setSubmitting(true);
    try {
      await careerApi.apply(id!, {
        coverLetter: coverLetter.trim(),
        cvUrl: cvUrl.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      await queryClient.invalidateQueries({ queryKey: ['job', id] });
      navigate('/applications');
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('common.error'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleApplyClick() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    if (user?.role !== 'STUDENT') {
      setError(t('careers.onlyStudentsApply'));
      return;
    }
    setShowApply(true);
  }

  if (isLoading) return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;

  if (isError || !job) {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900">{t('careers.jobNotFound')}</h1>
        <Link to="/jobs" className="mt-4 inline-block text-blue-600 hover:underline">
          {t('careers.backToJobs')}
        </Link>
      </div>
    );
  }

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);
  const formattedDeadline = job.deadline
    ? new Date(job.deadline).toLocaleDateString(i18n.language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div className="max-w-5xl mx-auto">
      <Link to="/jobs" className="text-sm text-blue-600 hover:underline">
        {t('careers.backToJobs')}
      </Link>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                job.type === 'INTERNSHIP'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              {t(`careers.type_${job.type}`)}
            </span>
            <span className="text-xs text-gray-500">{t(`careers.level_${job.level}`)}</span>
            {job.isRemote && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                {t('careers.remote')}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-bold text-gray-900">{job.title}</h1>
          <p className="mt-1 text-base text-gray-700">{job.company.name}</p>

          <div className="mt-6 text-sm text-gray-700 whitespace-pre-line">
            {job.description}
          </div>

          {job.requirements && (
            <div className="mt-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">
                {t('careers.requirements')}
              </h2>
              <div className="text-sm text-gray-700 whitespace-pre-line">
                {job.requirements}
              </div>
            </div>
          )}

          {job.company.description && (
            <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900 mb-2">
                {t('careers.aboutCompany')}
              </h2>
              <p className="text-sm text-gray-700">{job.company.description}</p>
              {job.company.website && (
                <a
                  href={job.company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-sm text-blue-600 hover:underline"
                >
                  {job.company.website} ↗
                </a>
              )}
            </div>
          )}
        </div>

        <aside className="lg:col-span-1">
          <div className="sticky top-8 space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">{t('careers.location')}</dt>
                  <dd className="font-medium text-gray-900 text-end">
                    {job.location ?? '—'}
                  </dd>
                </div>
                {salary && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500">{t('careers.salary')}</dt>
                    <dd className="font-medium text-gray-900 text-end">{salary}</dd>
                  </div>
                )}
                {formattedDeadline && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500">{t('careers.deadline')}</dt>
                    <dd className="font-medium text-gray-900 text-end">
                      {formattedDeadline}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-gray-500">{t('careers.applicants')}</dt>
                  <dd className="font-medium text-gray-900 text-end">
                    {job.applicationCount}
                  </dd>
                </div>
              </dl>

              {error && (
                <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              {alreadyApplied ? (
                <div className="mt-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 text-center">
                  {t('careers.alreadyApplied')}
                </div>
              ) : (
                <button
                  onClick={handleApplyClick}
                  className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {t('careers.applyNow')}
                </button>
              )}
            </div>

            {showApply && (
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3"
              >
                <h2 className="text-base font-semibold text-gray-900">
                  {t('careers.applyTitle')}
                </h2>

                <div>
                  <label htmlFor="coverLetter" className="block text-sm font-medium text-gray-700">
                    {t('careers.coverLetter')}
                  </label>
                  <textarea
                    id="coverLetter"
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    rows={6}
                    placeholder={t('careers.coverLetterPlaceholder')}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-gray-500">{t('careers.coverLetterHint')}</p>
                </div>

                <div>
                  <label htmlFor="cvUrl" className="block text-sm font-medium text-gray-700">
                    {t('careers.cvUrl')}{' '}
                    <span className="text-gray-400">({t('common.optional')})</span>
                  </label>
                  <input
                    id="cvUrl"
                    type="url"
                    value={cvUrl}
                    onChange={(e) => setCvUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowApply(false)}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? t('careers.submitting') : t('careers.submitApplication')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}