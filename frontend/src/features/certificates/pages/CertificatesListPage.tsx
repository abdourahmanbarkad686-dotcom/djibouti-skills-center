import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { certificateApi } from '../../../services/apiClient';

export function CertificatesListPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['certificates'],
    queryFn: () => certificateApi.listMine(),
  });

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(i18n.language, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-56 bg-gray-100 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {t('common.error')}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <div className="text-5xl mb-4">ðŸ†</div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('certificates.noCertificates')}
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          {t('certificates.noCertificatesDesc')}
        </p>
        <Link
          to="/courses"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          {t('certificates.browseCourses')}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('certificates.myTitle')}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('certificates.count', { count: data.length })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.map((cert) => (
          <Link
            key={cert.id}
            to={`/certificates/${cert.id}`}
            className="group flex flex-col rounded-2xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
          >
            <div className="aspect-[297/210] bg-gradient-to-br from-blue-50 to-indigo-50 p-4 flex items-center justify-center">
              <div className="w-full h-full border-2 border-blue-600 flex flex-col items-center justify-center text-center">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-blue-600">
                  Djibouti Skills Center
                </p>
                <p className="mt-1 text-sm font-serif font-bold text-slate-900">
                  {t('certificates.certificate')}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {t('certificates.ofCompletion')}
                </p>
              </div>
            </div>

            <div className="flex-1 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-medium text-gray-500">
                  {cert.course.category}
                </span>
                <span className="text-xs text-gray-400">Â·</span>
                <span className="text-xs font-medium text-gray-500">
                  {t(`levels.${cert.course.level}`)}
                </span>
                {cert.status === 'REVOKED' && (
                  <span className="ms-auto text-xs rounded-full bg-red-100 text-red-800 px-2 py-0.5 font-medium">
                    {t('certificates.revoked')}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600">
                {cert.course.title}
              </h3>
              <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                <span>{cert.number}</span>
                <span>{formatDate(cert.issuedAt)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}