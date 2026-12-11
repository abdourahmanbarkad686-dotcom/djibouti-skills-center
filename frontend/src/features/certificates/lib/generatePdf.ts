import type { CertificateDetail } from '../../../types';

function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Downloads the certificate as a PDF.
 * jsPDF is imported dynamically so it's not in the initial bundle.
 * Saves ~380 kB on first page load; loaded only when user clicks Download PDF.
 */
export async function downloadCertificatePdf(
  cert: CertificateDetail,
  locale = 'en',
): Promise<void> {
  const { jsPDF } = await import('jspdf');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297;
  const H = 210;
  const cx = W / 2;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1.5);
  doc.rect(8, 8, W - 16, H - 16);

  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.4);
  doc.rect(11, 11, W - 22, H - 22);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235);
  doc.text('Djibouti Skills Center', cx, 35, { align: 'center' });

  doc.setFontSize(32);
  doc.setFont('times', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Certificate of Completion', cx, 52, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('This is to certify that', cx, 68, { align: 'center' });

  doc.setFontSize(28);
  doc.setFont('times', 'bold');
  doc.setTextColor(15, 23, 42);
  const nameLines = doc.splitTextToSize(cert.student.fullName, 220) as string[];
  let y = 85;
  nameLines.forEach((line) => {
    doc.text(line, cx, y, { align: 'center' });
    y += 12;
  });

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(cx - 50, y - 4, cx + 50, y - 4);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('has successfully completed the course', cx, y + 10, { align: 'center' });

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235);
  const courseLines = doc.splitTextToSize(cert.course.title, 240) as string[];
  let cy = y + 22;
  courseLines.forEach((line) => {
    doc.text(line, cx, cy, { align: 'center' });
    cy += 8;
  });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Issued on ${formatDate(cert.issuedAt, locale)} by ${cert.issuerName}`,
    cx,
    cy + 8,
    { align: 'center' },
  );

  const bottomY = H - 25;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text(cert.number, 20, bottomY - 4);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Certificate number', 20, bottomY + 1);

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(cx - 25, bottomY - 8, cx + 25, bottomY - 8);
  doc.text('Authorized signature', cx, bottomY + 1, { align: 'center' });

  const verifyUrl = `${window.location.origin}/verify-certificate/${cert.number}`;
  doc.setFontSize(8);
  doc.text(verifyUrl, W - 20, bottomY - 4, { align: 'right' });
  doc.text('Verify online', W - 20, bottomY + 1, { align: 'right' });

  doc.save(`Djibouti Skills Center-${cert.number}.pdf`);
}