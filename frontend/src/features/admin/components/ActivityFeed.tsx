import { useTranslation } from 'react-i18next';
import type { AuditLogEntry } from '../../../types';

const ACTION_ICON: Record<string, string> = {
  COURSE_APPROVED: '✅',
  COURSE_REJECTED: '❌',
  USER_SUSPENDED: '🚫',
  USER_ACTIVATED: '🔓',
  CATEGORY_CREATED: '➕',
  CATEGORY_UPDATED: '✏️',
  CATEGORY_DELETED: '🗑️',
  SKILL_CREATED: '➕',
  SKILL_UPDATED: '✏️',
  SKILL_DELETED: '🗑️',
  CERTIFICATE_REVOKED: '🚫',
  COMPANY_VERIFIED: '✅',
  COMPANY_REJECTED: '❌',
};

function useRelativeTime() {
  const { t } = useTranslation();
  return (iso: string): string => {
    const ms = Date.now() - new Date(iso).getTime();
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return t('admin.dashboardPage.justNow');
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return t('admin.dashboardPage.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('admin.dashboardPage.hoursAgo', { count: hours });
    const days = Math.floor(hours / 24);
    return t('admin.dashboardPage.daysAgo', { count: days });
  };
}

export function ActivityFeed({ entries }: { entries: AuditLogEntry[] }) {
  const { t } = useTranslation();
  const formatRelative = useRelativeTime();

  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-gray-500">
        {t('admin.dashboardPage.noActivity')}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100">
      {entries.map((entry) => {
        const label = t(`admin.actions.${entry.action}`, { defaultValue: entry.action });
        const icon = ACTION_ICON[entry.action] ?? '•';
        const meta = entry.metadata as Record<string, unknown> | null;
        const targetName =
          (meta?.title as string) ??
          (meta?.name as string) ??
          (meta?.fullName as string) ??
          (meta?.number as string) ??
          entry.targetType.toLowerCase();

        return (
          <li key={entry.id} className="flex items-start gap-3 py-3">
            <span className="text-base shrink-0 mt-0.5" aria-hidden="true">
              {icon}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-900">
                <span className="font-medium">{entry.actor.fullName}</span> {label}{' '}
                <span className="font-medium">{targetName}</span>
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                {formatRelative(entry.createdAt)} · {entry.action}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}