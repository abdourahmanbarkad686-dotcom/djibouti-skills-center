import type { CertificateDetail, VerifyResult } from '../../../types';

interface CertificateDesignProps {
  data: CertificateDetail | VerifyResult['certificate'];
  isRevoked?: boolean;
}

function isDetail(d: CertificateDetail | VerifyResult['certificate']): d is CertificateDetail {
  return 'student' in d;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function CertificateDesign({ data, isRevoked = false }: CertificateDesignProps) {
  const studentName = isDetail(data) ? data.student.fullName : data.studentName ?? '';
  const courseTitle = isDetail(data) ? data.course.title : data.courseTitle ?? '';
  const issuerName = isDetail(data) ? data.issuerName : data.issuerName ?? 'Djibouti Skills Center';

  const verifyUrl = `${window.location.origin}/verify-certificate/${data.number}`;

  return (
    <div
      className={`relative bg-white overflow-hidden shadow-lg ${
        isRevoked ? 'opacity-75' : ''
      }`}
      style={{ aspectRatio: '297 / 210' }}
    >
      {/* Outer border */}
      <div className="absolute inset-3 border-2 border-slate-900" />
      {/* Inner border */}
      <div className="absolute inset-5 border border-blue-600" />

      {/* Watermark */}
      {isRevoked && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-red-500 text-7xl font-black tracking-wider rotate-[-20deg] opacity-30">
            REVOKED
          </span>
        </div>
      )}

      <div className="relative h-full flex flex-col items-center justify-center px-16 py-8 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-blue-600">
          Djibouti Skills Center
        </p>

        <h1 className="mt-3 text-3xl md:text-4xl font-serif font-bold text-slate-900">
          Certificate of Completion
        </h1>

        <p className="mt-6 text-sm text-slate-500">This is to certify that</p>

        <p className="mt-3 text-2xl md:text-3xl font-serif font-bold text-slate-900">
          {studentName}
        </p>
        <div className="mt-2 h-px w-64 bg-slate-300" />

        <p className="mt-4 text-sm text-slate-500">has successfully completed the course</p>

        <p className="mt-2 text-lg md:text-xl font-semibold text-blue-700 max-w-2xl">
          {courseTitle}
        </p>

        <p className="mt-6 text-xs text-slate-500">
          Issued on {formatDate(data.issuedAt)} by {issuerName}
        </p>

        <div className="absolute bottom-10 left-10 right-10 flex items-end justify-between text-xs text-slate-500">
          <div className="text-start">
            <p className="font-semibold text-slate-700">{data.number}</p>
            <p>Certificate number</p>
          </div>
          <div className="text-center">
            <div className="w-32 h-px bg-slate-400 mb-1 mx-auto" />
            <p>Authorized signature</p>
          </div>
          <div className="text-end">
            <p className="text-slate-400 break-all max-w-[180px]">{verifyUrl}</p>
            <p>Verify online</p>
          </div>
        </div>
      </div>
    </div>
  );
}