import type { CertificateDetail } from '../../../types';

/**
 * Downloads the certificate as a high-resolution PDF.
 * Uses html2canvas to capture the exact DOM element (preserving fonts, borders, colors)
 * and embeds it into a landscape A4 PDF.
 */
export async function downloadCertificatePdf(
  cert: CertificateDetail,
  element: HTMLElement,
  _locale = 'en',
): Promise<void> {
  // Dynamic imports to keep the main bundle small
  const { jsPDF } = await import('jspdf');
  const html2canvas = (await import('html2canvas')).default;

  // Wait for fonts to be fully loaded before capturing
  await document.fonts.ready;

  const canvas = await html2canvas(element, {
    scale: 2, // High resolution (retina)
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.95);

  // A4 Landscape dimensions in mm
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  pdf.addImage(imgData, 'JPEG', 0, 0, 297, 210);
  pdf.save(`DjiboutiSkillsCenter-${cert.number}.pdf`);
}