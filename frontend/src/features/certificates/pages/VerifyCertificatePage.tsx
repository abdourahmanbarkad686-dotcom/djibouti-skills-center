import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { certificateApi } from '../../../services/apiClient';
import { CertificateDesign } from '../components/CertificateDesign';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import type { ApiError } from '../../../types';
import axios from 'axios';

export function VerifyCertificatePage() {
  const { t, i18n } = useTranslation();
  const [number, setNumber] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['verify-certificate', submitted],
    queryFn: () => certificateApi.verify(submitted!),
    enabled: !!submitted,
    retry: false,
  });

  const notFound =
    isError && axios.isAxiosError<ApiError>(error) && error.response?.status === 404;

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(i18n.language, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!number.trim()) return;
    setSubmitted(number.trim());
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="text-xl font-bold text-gray-900">
            Djibouti<span className="text-blue-600">Learn</span>
          </a>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">{t('verify.title')}</h1>
          <p className="mt-2 text-sm text-gray-600">{t('verify.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 max-w-xl mx-auto">
          <input
            type="text"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder={t('verify.placeholder')}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!number.trim() || isLoading}
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? t('verify.verifying') : t('verify.verifyBtn')}
          </button>
        </form>

        <div className="mt-10">
          {notFound && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-3xl mb-2">❌</p>
              <h2 className="text-lg font-semibold text-red-900">
                {t('verify.notFoundTitle')}
              </h2>
              <p className="mt-1 text-sm text-red-700">
                {t('verify.notFoundDesc', { number: submitted })}
              </p>
            </div>
          )}

          {isError && !notFound && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {t('verify.error')}
            </div>
          )}

          {data && data.valid && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
                <p className="text-3xl mb-2">✅</p>
                <h2 className="text-lg font-semibold text-green-900">
                  {t('verify.validTitle')}
                </h2>
                <p className="mt-1 text-sm text-green-700">
                  {t('verify.validDesc', { issuer: data.certificate.issuerName ?? '' })}
                </p>
              </div>

              <CertificateDesign data={data.certificate} />
            </div>
          )}

          {data && !data.valid && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-3xl mb-2">⚠️</p>
              <h2 className="text-lg font-semibold text-red-900">
                {t('verify.revokedTitle')}
              </h2>
              <p className="mt-1 text-sm text-red-700">
                {t('verify.revokedDesc', {
                  number: data.certificate.number,
                  date: formatDate(data.certificate.issuedAt),
                })}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}