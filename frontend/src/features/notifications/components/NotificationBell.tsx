import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { notificationsApi } from '../../../services/apiClient';
import type { AppNotification } from '../../../types';

const TYPE_ICON: Record<string, string> = {
  COURSE_APPROVED: '✅',
  COURSE_REJECTED: '❌',
  APPLICATION_STATUS_CHANGED: '📩',
  CERTIFICATE_ISSUED: '🏆',
  COMPANY_VERIFIED: '✅',
  COMPANY_REJECTED: '❌',
};

function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function NotificationBell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data: unread } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const { data: items } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(8),
    enabled: open,
  });

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const count = unread?.count ?? 0;

  async function handleItemClick(n: AppNotification) {
    if (!n.readAt) {
      await notificationsApi.markRead(n.id);
      await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
    setOpen(false);
    if (n.url) navigate(n.url);
  }

  async function handleMarkAll() {
    await notificationsApi.markAllRead();
    await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-100"
        aria-label={t('notifications.title', { defaultValue: 'Notifications' })}
      >
        <span className="text-base" aria-hidden="true">
          🔔
        </span>
        {count > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center px-1">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 mt-1 w-80 sm:w-96 max-h-[70vh] overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg z-50">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <p className="text-sm font-semibold text-gray-900">
              {t('notifications.title', { defaultValue: 'Notifications' })}
            </p>
            {count > 0 && (
              <button
                onClick={handleMarkAll}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                {t('notifications.markAllRead', { defaultValue: 'Mark all read' })}
              </button>
            )}
          </div>

          {!items && (
            <div className="px-4 py-6 text-center text-sm text-gray-500">
              {t('common.loading')}
            </div>
          )}

          {items && items.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              {t('notifications.empty', { defaultValue: 'No notifications yet.' })}
            </div>
          )}

          {items && items.length > 0 && (
            <ul className="divide-y divide-gray-100">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => handleItemClick(n)}
                    className={`w-full text-start px-4 py-3 hover:bg-gray-50 transition-colors ${
                      n.readAt ? '' : 'bg-blue-50/40'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-lg shrink-0" aria-hidden="true">
                        {TYPE_ICON[n.type] ?? '🔔'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{n.title}</p>
                        <p className="mt-0.5 text-xs text-gray-600 line-clamp-2">{n.message}</p>
                        <p className="mt-1 text-[11px] text-gray-400">
                          {formatRelative(n.createdAt)}
                        </p>
                      </div>
                      {!n.readAt && (
                        <span className="mt-1 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-gray-100 px-4 py-3 text-center text-sm font-medium text-blue-600 hover:bg-gray-50"
          >
            {t('notifications.viewAll', { defaultValue: 'View all' })}
          </Link>
        </div>
      )}
    </div>
  );
}