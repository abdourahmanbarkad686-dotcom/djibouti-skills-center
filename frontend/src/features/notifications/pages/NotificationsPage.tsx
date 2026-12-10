import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { notificationsApi } from '../../../services/apiClient';

const TYPE_ICON: Record<string, string> = {
  COURSE_APPROVED: '✅',
  COURSE_REJECTED: '❌',
  APPLICATION_STATUS_CHANGED: '📩',
  CERTIFICATE_ISSUED: '🏆',
  COMPANY_VERIFIED: '✅',
  COMPANY_REJECTED: '❌',
};

function formatDateTime(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['notifications', 'full'],
    queryFn: () => notificationsApi.list(100),
  });

  async function handleMarkRead(id: string) {
    await notificationsApi.markRead(id);
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
  }

  async function handleMarkAll() {
    await notificationsApi.markAllRead();
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {t('common.error')}
      </div>
    );
  }

  const unreadCount = data?.filter((n) => !n.readAt).length ?? 0;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('notifications.title', { defaultValue: 'Notifications' })}
          </h1>
          {unreadCount > 0 && (
            <p className="mt-1 text-sm text-gray-600">
              {t('notifications.unreadCount', {
                count: unreadCount,
                defaultValue: '{{count}} unread',
              })}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAll}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            {t('notifications.markAllRead', { defaultValue: 'Mark all read' })}
          </button>
        )}
      </div>

      {!data || data.length === 0 ? (
        <div className="text-center py-16 max-w-md mx-auto">
          <div className="text-5xl mb-4">🔔</div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t('notifications.empty', { defaultValue: 'No notifications yet.' })}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {t('notifications.emptyDesc', {
              defaultValue: 'Updates about your courses, applications, and certificates will appear here.',
            })}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {data.map((n) => {
            const inner = (
              <div className="flex items-start gap-3">
                <span className="text-xl shrink-0" aria-hidden="true">
                  {TYPE_ICON[n.type] ?? '🔔'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                  <p className="mt-0.5 text-sm text-gray-600">{n.message}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {formatDateTime(n.createdAt, i18n.language)}
                  </p>
                </div>
                {!n.readAt && (
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                )}
              </div>
            );

            return (
              <li
                key={n.id}
                className={`rounded-2xl border bg-white p-4 ${
                  n.readAt ? 'border-gray-200' : 'border-blue-200 bg-blue-50/40'
                }`}
              >
                {n.url ? (
                  <Link
                    to={n.url}
                    onClick={() => {
                      if (!n.readAt) void handleMarkRead(n.id);
                    }}
                    className="block"
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    onClick={() => {
                      if (!n.readAt) void handleMarkRead(n.id);
                    }}
                    className="block w-full text-start"
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}