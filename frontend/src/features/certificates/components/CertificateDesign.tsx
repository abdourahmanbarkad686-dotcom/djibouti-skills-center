import { forwardRef } from 'react';
import type { CertificateDetail, VerifyResult } from '../../../types';

interface CertificateDesignProps {
  data: CertificateDetail | VerifyResult['certificate'];
  isRevoked?: boolean;
}

function isDetail(d: CertificateDetail | VerifyResult['certificate']): d is CertificateDetail {
  return 'student' in d;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export const CertificateDesign = forwardRef<HTMLDivElement, CertificateDesignProps>(
  ({ data, isRevoked = false }, ref) => {
    const studentName = isDetail(data) ? data.student.fullName : data.studentName ?? '';
    const courseTitle = isDetail(data) ? data.course.title : data.courseTitle ?? '';
    const issuerName = isDetail(data) ? data.issuerName : data.issuerName ?? 'Djibouti Skills Center';
    const verifyUrl = `${window.location.origin}/verify-certificate/${data.number}`;

    // Brand Colors (inline hex — html2canvas cannot parse oklch from Tailwind v4)
    const navy = '#101D3A';
    const royal = '#2463D3';
    const gold = '#C7A45A';
    const grayMuted = '#6b7280';      // replaces text-gray-500
    const graySubtle = '#9ca3af';     // replaces text-gray-400
    const red = '#ef4444';            // replaces text-red-500 / border-red-500

    return (
      <div
        ref={ref}
        className={`relative bg-white overflow-hidden shadow-2xl ${isRevoked ? 'opacity-75' : ''}`}
        style={{ aspectRatio: '297 / 210', color: navy, fontFamily: 'system-ui, sans-serif' }}
      >
        {/* Subtle background pattern/watermark */}
        <div
          className="absolute inset-0 flex items-center justify-center opacity-[0.03] select-none pointer-events-none"
          style={{ fontSize: '300px', fontWeight: 900, color: navy, fontFamily: 'serif' }}
        >
          DSC
        </div>

        {/* Outer Gold Border */}
        <div className="absolute inset-4" style={{ border: `4px solid ${gold}` }} />
        {/* Inner Navy Border */}
        <div className="absolute inset-6" style={{ border: `1px solid ${navy}` }} />

        {/* Gold Corner Ornaments */}
        <div className="absolute top-6 left-6 w-12 h-12 border-t-4 border-l-4" style={{ borderColor: gold }} />
        <div className="absolute top-6 right-6 w-12 h-12 border-t-4 border-r-4" style={{ borderColor: gold }} />
        <div className="absolute bottom-6 left-6 w-12 h-12 border-b-4 border-l-4" style={{ borderColor: gold }} />
        <div className="absolute bottom-6 right-6 w-12 h-12 border-b-4 border-r-4" style={{ borderColor: gold }} />

        {/* Revoked Watermark */}
        {isRevoked && (
          <div className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none">
            <span
              className="text-8xl font-black tracking-widest rotate-[-20deg] opacity-30 border-8 p-4 rounded-xl"
              style={{ color: red, borderColor: red }}
            >
              REVOKED
            </span>
          </div>
        )}

        {/* Content Container */}
        <div className="relative h-full flex flex-col items-center justify-between px-16 py-12 text-center z-10">
          {/* Header */}
          <div>
            <h2
              className="text-3xl font-bold tracking-[0.2em] uppercase"
              style={{ color: royal, fontFamily: 'serif' }}
            >
              {issuerName}
            </h2>
            <p className="mt-2 text-xs tracking-[0.4em] font-medium" style={{ color: gold }}>
              LEARNING • SKILLS • ACHIEVEMENT
            </p>
          </div>

          {/* Body */}
          <div className="w-full">
            <h1 className="text-4xl font-serif font-bold tracking-wide mt-4" style={{ color: navy }}>
              CERTIFICATE OF COMPLETION
            </h1>

            <p className="mt-8 text-sm uppercase tracking-widest" style={{ color: grayMuted }}>
              This certificate is proudly presented to
            </p>

            <h3
              className="mt-4 text-4xl font-bold italic"
              style={{ color: royal, fontFamily: 'serif' }}
            >
              {studentName}
            </h3>

            <div className="w-24 h-px mx-auto mt-4" style={{ backgroundColor: gold }} />

            <p className="mt-6 text-sm uppercase tracking-widest" style={{ color: grayMuted }}>
              For successfully completing the course
            </p>

            <h4
              className="mt-3 text-2xl font-bold max-w-2xl mx-auto"
              style={{ color: navy, fontFamily: 'serif' }}
            >
              {courseTitle}
            </h4>
          </div>

          {/* Footer */}
          <div className="w-full flex justify-between items-end text-left">
            {/* Left: Date & Seal */}
            <div className="w-1/3 flex flex-col items-start gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider" style={{ color: graySubtle }}>
                  Date of Issue
                </p>
                <p className="text-sm font-semibold" style={{ color: navy }}>
                  {formatDate(data.issuedAt)}
                </p>
              </div>

              {/* CSS Seal */}
              <div className="relative flex items-center justify-center w-20 h-20 mt-2">
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundColor: gold,
                    clipPath:
                      'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
                  }}
                />
                <div
                  className="absolute inset-2 rounded-full border-2 flex flex-col items-center justify-center bg-white"
                  style={{ borderColor: gold }}
                >
                  <span className="text-[10px] font-bold leading-tight" style={{ color: royal }}>
                    DSC
                  </span>
                  <span className="text-[8px] leading-tight" style={{ color: grayMuted }}>
                    VERIFIED
                  </span>
                </div>
              </div>
            </div>

            {/* Center: Signature */}
            <div className="w-1/3 flex flex-col items-center justify-end pb-2">
              <div className="w-48 border-b-2 mb-2" style={{ borderColor: navy }} />
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: navy }}>
                Authorized Signature
              </p>
              <p className="text-[10px]" style={{ color: graySubtle }}>
                Director of Education
              </p>
            </div>

            {/* Right: Verification */}
            <div className="w-1/3 flex flex-col items-end text-right">
              <div>
                <p className="text-xs uppercase tracking-wider" style={{ color: graySubtle }}>
                  Certificate ID
                </p>
                <p className="text-sm font-bold font-mono tracking-wider" style={{ color: navy }}>
                  {data.number}
                </p>
              </div>

              <div className="mt-4">
                <p className="text-[10px] uppercase tracking-wider" style={{ color: graySubtle }}>
                  Verify Online At:
                </p>
                <p
                  className="text-xs font-medium mt-0.5 break-all max-w-[200px]"
                  style={{ color: royal }}
                >
                  {verifyUrl}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);

CertificateDesign.displayName = 'CertificateDesign';