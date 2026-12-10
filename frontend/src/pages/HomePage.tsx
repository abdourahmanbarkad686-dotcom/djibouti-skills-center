import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function HomePage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900">
          Djibouti<span className="text-blue-600">Learn</span>
        </h1>
        <p className="mt-6 text-lg text-gray-600">{t('home.tagline')}</p>

        <div className="mt-10 flex justify-center gap-4">
          <Link
            to="/login"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t('common.logIn')}
          </Link>
          <Link
            to="/register"
            className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            {t('auth.createAccount')}
          </Link>
        </div>
      </div>
    </div>
  );
}