import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { JobListItem } from '../../../types';

function formatSalary(
  min: number | null,
  max: number | null,
  currency: string | null,
): string | null {
  if (min == null && max == null) return null;
  const cur = currency ?? '';
  if (min != null && max != null)
    return `${cur} ${min.toLocaleString()} – ${max.toLocaleString()}`;
  if (min != null) return `${cur} ${min.toLocaleString()}+`;
  return `Up to ${cur} ${max!.toLocaleString()}`;
}

export function JobCard({ job }: { job: JobListItem }) {
  const { t } = useTranslation();
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);

  return (
    <Link
      to={`/jobs/${job.id}`}
      className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 shrink-0 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center text-lg font-bold">
          {job.company.name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                job.type === 'INTERNSHIP'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              {t(`careers.type_${job.type}`)}
            </span>
            <span className="text-xs font-medium text-gray-500">
              {t(`careers.level_${job.level}`)}
            </span>
            {job.isRemote && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                {t('careers.remote')}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-base font-semibold text-gray-900 group-hover:text-blue-600 line-clamp-2">
            {job.title}
          </h3>
          <p className="mt-1 text-sm text-gray-600 truncate">{job.company.name}</p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 gap-2">
        <span className="truncate">{job.location ?? '—'}</span>
        {salary && <span className="font-medium text-gray-700 shrink-0">{salary}</span>}
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
        <span>{t('careers.applications', { count: job.applicationCount })}</span>
        {job.deadline && (
          <span>
            {t('careers.applyBy', {
              date: new Date(job.deadline).toLocaleDateString(),
            })}
          </span>
        )}
      </div>
    </Link>
  );
}