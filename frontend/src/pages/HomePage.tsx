import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { courseApi } from '../services/apiClient';
import { CourseCard } from '../features/courses/components/CourseCard';

export function HomePage() {
  const { t } = useTranslation();

  // Fetch the 3 newest courses to show on the homepage
  const { data: featuredCourses } = useQuery({
    queryKey: ['home-featured-courses'],
    queryFn: () => courseApi.list({ limit: 3, sort: 'newest' }),
  });

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden bg-slate-900 pt-16 pb-32 md:pt-24 md:pb-40">
        {/* Abstract background shape */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600 rounded-full blur-3xl opacity-30"></div>
        <div className="absolute top-1/2 -left-24 w-72 h-72 bg-indigo-500 rounded-full blur-3xl opacity-20"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-6">
            {t('home.heroTitle', 'Unlock Your Potential in Djibouti')}
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-lg md:text-xl text-slate-300 mb-10">
            {t('home.heroSubtitle', 'Learn from local experts, earn verified certificates, and connect directly with top employers.')}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to="/courses"
              className="rounded-lg bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
            >
              {t('home.browseCourses', 'Browse Courses')}
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-white/10 px-8 py-3.5 text-base font-semibold text-white backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-colors"
            >
              {t('home.joinTeacher', 'Become an Instructor')}
            </Link>
          </div>
        </div>
      </section>

      {/* ================= STATS SECTION ================= */}
      <section className="relative -mt-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-xl flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-gray-100 overflow-hidden border border-gray-100">
          <div className="flex-1 p-8 text-center">
            <p className="text-3xl font-bold text-slate-900">6+</p>
            <p className="text-sm font-medium text-gray-500 mt-1">Expert Instructors</p>
          </div>
          <div className="flex-1 p-8 text-center">
            <p className="text-3xl font-bold text-slate-900">12+</p>
            <p className="text-sm font-medium text-gray-500 mt-1">Active Students</p>
          </div>
          <div className="flex-1 p-8 text-center">
            <p className="text-3xl font-bold text-slate-900">100%</p>
            <p className="text-sm font-medium text-gray-500 mt-1">Verified Certificates</p>
          </div>
        </div>
      </section>

      {/* ================= FEATURES SECTION ================= */}
      <section className="py-24 bg-gray-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-slate-900">Why Choose Djibouti Skills Center?</h2>
            <p className="mt-4 text-lg text-gray-600">We bridge the gap between education and employment.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
              <div className="mx-auto w-14 h-14 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center text-2xl mb-6">
                📚
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Learn Local Skills</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Access high-quality courses taught by Djiboutian experts in Video, PDF, and Text formats.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
              <div className="mx-auto w-14 h-14 bg-green-100 text-green-600 rounded-xl flex items-center justify-center text-2xl mb-6">
                🏆
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Verified Certificates</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Pass the quizzes and get a certificate with a public URL that any employer can verify.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
              <div className="mx-auto w-14 h-14 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center text-2xl mb-6">
                💼
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Get Hired</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Build your skills profile, upload your CV, and apply directly to verified local companies.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURED COURSES ================= */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-bold text-slate-900">Featured Courses</h2>
              <p className="mt-2 text-gray-600">Start learning with our top-rated courses.</p>
            </div>
            <Link to="/courses" className="hidden sm:block text-blue-600 font-medium hover:underline">
              View all courses →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCourses?.items.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
          
          <div className="mt-8 text-center sm:hidden">
            <Link to="/courses" className="text-blue-600 font-medium hover:underline">
              View all courses →
            </Link>
          </div>
        </div>
      </section>

      {/* ================= CTA SECTION ================= */}
      <section className="bg-blue-600 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to start your journey?</h2>
          <p className="text-blue-100 mb-8 text-lg">Join thousands of learners building their future in Djibouti.</p>
          <Link
            to="/register"
            className="inline-block rounded-lg bg-white px-8 py-3.5 text-base font-bold text-blue-600 shadow-sm hover:bg-gray-50 transition-colors"
          >
            Create Free Account
          </Link>
        </div>
      </section>
    </div>
  );
}