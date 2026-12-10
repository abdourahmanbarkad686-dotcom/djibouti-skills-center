import { prisma } from '../../config/database.js';
import { notificationsRepository } from './notifications.repository.js';
import type { Prisma } from '@prisma/client';

/**
 * Create a notification. Fire-and-forget — never throws.
 * Callers don't need to await this.
 */
export async function createNotification(params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  url?: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  try {
    const payload = {
      title: params.title,
      message: params.message,
      url: params.url ?? null,
      ...(params.data ?? {}),
    } as Prisma.InputJsonValue;

    await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        payload,
      },
    });
  } catch (err) {
    console.error('[NOTIFICATION FAILED]', params.type, err);
  }
}

function toDto(n: {
  id: string;
  type: string;
  payload: Prisma.JsonValue;
  readAt: Date | null;
  createdAt: Date;
}) {
  const p = (n.payload ?? {}) as Record<string, unknown>;
  return {
    id: n.id,
    type: n.type,
    title: typeof p.title === 'string' ? p.title : '',
    message: typeof p.message === 'string' ? p.message : '',
    url: typeof p.url === 'string' ? p.url : null,
    data: p,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  };
}

export const notificationsService = {
  async list(userId: string, limit: number) {
    const items = await notificationsRepository.list(userId, limit);
    return items.map(toDto);
  },

  async unreadCount(userId: string) {
    const count = await notificationsRepository.countUnread(userId);
    return { count };
  },

  async markRead(userId: string, notificationId: string) {
    await notificationsRepository.markRead(userId, notificationId);
    return { ok: true };
  },

  async markAllRead(userId: string) {
    const result = await notificationsRepository.markAllRead(userId);
    return { updated: result.count };
  },

  async delete(userId: string, notificationId: string) {
    await notificationsRepository.delete(userId, notificationId);
    return { deleted: true };
  },
};