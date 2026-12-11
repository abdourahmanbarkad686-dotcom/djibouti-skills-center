import crypto from 'crypto';
import { AppError } from '../../utils/AppError.js';
import { writeAudit } from '../../utils/audit.js';
import { certificateRepository } from './certificate.repository.js';
import { prisma } from '../../config/database.js';

const ISSUER_NAME = 'Djibouti Skills Center';

function generateVerificationHash(): string {
  return crypto.randomBytes(32).toString('hex');
}

export interface CertificateListItem {
  id: string;
  number: string;
  issuedAt: string;
  status: 'VALID' | 'REVOKED';
  course: {
    id: string;
    slug: string;
    title: string;
    level: string;
    language: string;
    category: string;
  };
}

export const certificateService = {
  /**
   * Idempotent issuance: if the student already has a certificate for this
   * course, we return it instead of creating a duplicate.
   * Called from learning.service.ts when enrollment flips to COMPLETED.
   */
  async issueCertificate(userId: string, courseId: string) {
    const existing = await certificateRepository.findExistingForUserAndCourse(
      userId,
      courseId,
    );
    if (existing) {
      return { certificate: existing, created: false };
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!user || !course) {
      throw new AppError(404, 'NOT_FOUND', 'User or course not found');
    }

    const verificationHash = generateVerificationHash();
    const certificate = await certificateRepository.createInTransaction(
      userId,
      courseId,
      ISSUER_NAME,
      verificationHash,
    );

    return { certificate, created: true };
  },

  async listForUser(userId: string): Promise<CertificateListItem[]> {
    const items = await certificateRepository.listForUser(userId);
    return items.map((c) => ({
      id: c.id,
      number: c.number,
      issuedAt: c.issuedAt.toISOString(),
      status: c.status,
      course: {
        id: c.course.id,
        slug: c.course.slug,
        title: c.course.title,
        level: c.course.level,
        language: c.course.language,
        category: c.course.category.name,
      },
    }));
  },

  async getById(id: string, requesterId: string, requesterRole: string) {
    const cert = await certificateRepository.findById(id);
    if (!cert) throw new AppError(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found');

    // Only the owner or an admin can view full certificate data
    if (cert.user.id !== requesterId && requesterRole !== 'ADMIN') {
      throw new AppError(403, 'AUTH_FORBIDDEN', 'You cannot access this certificate');
    }

    return {
      id: cert.id,
      number: cert.number,
      issuedAt: cert.issuedAt.toISOString(),
      status: cert.status,
      issuerName: cert.issuerName,
      student: {
        id: cert.user.id,
        fullName: cert.user.fullName,
        email: cert.user.email,
      },
      course: {
        id: cert.course.id,
        slug: cert.course.slug,
        title: cert.course.title,
        level: cert.course.level,
        language: cert.course.language,
        category: cert.course.category.name,
        instructor: cert.course.instructor.fullName,
      },
    };
  },

  /**
   * Public verification. No auth required.
   * - Unknown number â†’ throws 404
   * - Revoked â†’ returns valid: false with a reason (200)
   * - Valid â†’ returns valid: true with public-safe data (200)
   */
  async verify(number: string) {
    const cert = await certificateRepository.findByNumber(number);

    if (!cert) {
      throw new AppError(
        404,
        'CERTIFICATE_NOT_FOUND',
        'No certificate found with this number',
      );
    }

    // Bump verification count in the background â€” do not block the response
    if (cert.verification) {
      void certificateRepository.recordVerification(cert.id).catch(() => {});
    }

    if (cert.status === 'REVOKED') {
      return {
        valid: false,
        reason: 'revoked',
        certificate: {
          number: cert.number,
          status: cert.status,
          issuedAt: cert.issuedAt.toISOString(),
        },
      };
    }

    return {
      valid: true,
      certificate: {
        number: cert.number,
        status: cert.status,
        issuedAt: cert.issuedAt.toISOString(),
        studentName: cert.user.fullName,
        courseTitle: cert.course.title,
        issuerName: cert.issuerName,
      },
    };
  },

  async listAll(query: { q?: string; page: number; limit: number }) {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await certificateRepository.listAll({
      q: query.q,
      skip,
      take: query.limit,
    });

    return {
      items: items.map((c) => ({
        id: c.id,
        number: c.number,
        issuedAt: c.issuedAt.toISOString(),
        status: c.status,
        student: c.user,
        course: c.course,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async revoke(adminId: string, certificateId: string) {
    const cert = await certificateRepository.findById(certificateId);
    if (!cert) throw new AppError(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found');
    if (cert.status === 'REVOKED') {
      throw new AppError(400, 'ALREADY_REVOKED', 'This certificate is already revoked');
    }

    await certificateRepository.revoke(certificateId);

    await writeAudit({
      actorId: adminId,
      action: 'CERTIFICATE_REVOKED',
      targetType: 'CERTIFICATE',
      targetId: certificateId,
      metadata: {
        number: cert.number,
        studentName: cert.user.fullName,
        courseTitle: cert.course.title,
      },
    });

    return { revoked: true };
  },
};