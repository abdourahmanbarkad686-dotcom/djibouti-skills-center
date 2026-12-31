import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 px-4 py-12 relative overflow-hidden">
      {/* Decorative blurred blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-72 w-72 rounded-full bg-purple-200/30 blur-3xl" />
      </div>

      {/* Brand */}
      <Link to="/" className="relative mb-8 flex items-center gap-2.5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-xl shadow-lg">
          D
        </div>
        <span className="text-2xl font-bold text-gray-900">
          Djibouti <span className="text-blue-600">Skills</span> Center
        </span>
      </Link>

      {/* Card */}
      <div className="relative w-full max-w-md bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-gray-200/60 p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
        </div>

        {children}

        <div className="mt-6 text-center text-sm text-gray-600">{footer}</div>
      </div>

      {/* Footer */}
      <p className="relative mt-8 text-xs text-gray-500">
        © {new Date().getFullYear()} Djibouti Skills Center
      </p>
    </div>
  );
}