import { useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { certificateApi } from '../../../services/apiClient';
import { CertificateDesign } from '../components/CertificateDesign';
import { downloadCertificatePdf } from '../lib/generatePdf';

export function CertificateDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  
  // Ref to capture the certificate DOM for PDF export
  const certificateRef = useRef<HTMLDivElement>(null);

  const { data: cert, isLoading, isError } = useQuery({
    queryKey: ['certificate', id],
    queryFn: () => certificateApi.getById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;
  }

  if (isError || !cert) {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900">
          {t('certificates.certificate')} — {t('course.notFound')}
        </h1>
        <Link
          to="/certificates"
          className="mt-4 inline-block text-blue-600 hover:underline"
        >
          {t('certificates.backToMyCertificates')}
        </Link>
      </div>
    );
  }

  const verifyUrl = `${window.location.origin}/verify-certificate/${cert.number}`;

  const formattedDate = new Date(cert.issuedAt).toLocaleDateString(i18n.language, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  async function copyVerifyLink() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', verifyUrl);
    }
  }

  async function handleDownloadPdf() {
    setPdfError(null);
    setPdfLoading(true);
    try {
      if (!certificateRef.current) throw new Error('Certificate not found');
      
      // Pass the DOM element to the PDF generator
      await downloadCertificatePdf(cert!, certificateRef.current, i18n.language);
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : 'Could not generate the PDF. Please try again.',
      );
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <div className="max-w-4xl">
      <Link to="/certificates" className="text-sm text-blue-600 hover:underline">
        {t('certificates.backToMyCertificates')}
      </Link>

      <div className="mt-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{cert.course.title}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {t('certificates.issuedOn', {
              date: formattedDate,
              issuer: cert.issuerName,
            })}{' '}
            · {cert.number}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void handleDownloadPdf()}
            disabled={pdfLoading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pdfLoading ? t('common.loading') : t('certificates.downloadPdf')}
          </button>
          <button
            onClick={() => void copyVerifyLink()}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            {copied ? t('certificates.copied') : t('certificates.copyVerifyLink')}
          </button>
          <Link
            to={`/verify-certificate/${cert.number}`}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            {t('certificates.viewPublicPage')}
          </Link>
        </div>
      </div>

      {pdfError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {pdfError}
        </div>
      )}

      {cert.status === 'REVOKED' && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <strong>{t('certificates.revokedWarning')}</strong>{' '}
          {t('certificates.revokedWarningDesc')}
        </div>
      )}

      <CertificateDesign 
        ref={certificateRef} 
        data={cert} 
        isRevoked={cert.status === 'REVOKED'} 
      />

      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-3">
          {t('certificates.verification')}
        </h2>
        <p className="text-sm text-gray-600">
          {t('certificates.verificationDesc')}
        </p>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
          <code className="flex-1 text-xs text-gray-700 break-all">{verifyUrl}</code>
          <button
            onClick={() => void copyVerifyLink()}
            className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
          >
            {copied ? t('certificates.copied') : t('certificates.copy')}
          </button>
        </div>
      </div>
    </div>
  );
}