import type { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';

/**
 * Record an admin action in the audit log.
 * Failures are swallowed (with a console error) so they never break
 * the primary business operation.
 */
export async function writeAudit(opts: {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: opts.actorId,
        action: opts.action,
        targetType: opts.targetType,
        targetId: opts.targetId ?? null,
        metadata: (opts.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  } catch (err) {
    console.error('[AUDIT FAILED]', opts.action, err);
  }
}