import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { courseApi } from '../services/apiClient';
import { CourseCard } from '../features/courses/components/CourseCard';

export function HomePage() {
  const { t } = useTranslation();

  const { data: featuredCourses, isLoading: coursesLoading } = useQuery({
    queryKey: ['home-featured-courses'],
    queryFn: () => courseApi.list({ limit: 3, sort: 'newest' }),
  });

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 pt-16 pb-40 md:pt-24 md:pb-48">
        {/* Dot grid pattern (inline — no external asset) */}
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }}
        />
        {/* Blurred color blobs */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500 rounded-full blur-3xl opacity-30" />
        <div className="absolute top-1/2 -left-24 w-72 h-72 bg-indigo-500 rounded-full blur-3xl opacity-25" />
        <div className="absolute bottom-0 right-1/3 w-64 h-64 bg-fuchsia-500 rounded-full blur-3xl opacity-20" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-4 py-1.5 text-xs font-medium text-white border border-white/20 mb-6">
            <span>🇩🇯</span>
            <span>{t('home.heroPill', 'Built in Djibouti')}</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-6">
            {t('home.heroTitle', 'Unlock Your Potential in Djibouti')}
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-lg md:text-xl text-slate-300 mb-10">
            {t(
              'home.heroSubtitle',
              'Learn from local experts, earn verified certificates, and connect directly with top employers.',
            )}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to="/courses"
              className="rounded-lg bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 hover:shadow-blue-500/40 transition-all"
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

      {/* ================= STATS (overlapping) ================= */}
      <section className="relative -mt-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 grid grid-cols-2 md:grid-cols-4 overflow-hidden">
          <StatBlock
            icon="👨‍🏫"
            value="6+"
            label={t('home.statsInstructors', 'Expert Instructors')}
          />
          <StatBlock
            icon="📚"
            value="10+"
            label={t('home.statsCourses', 'Available Courses')}
          />
          <StatBlock
            icon="🎓"
            value="12+"
            label={t('home.statsStudents', 'Active Students')}
          />
          <StatBlock
            icon="🏆"
            value="100%"
            label={t('home.statsCertificates', 'Verified Certificates')}
          />
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
              {t('home.howItWorks', 'How it works')}
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              {t(
                'home.howItWorksSubtitle',
                'Three simple steps from learning to earning.',
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <StepCard
              step={1}
              icon="📚"
              accent="blue"
              title={t('home.step1Title', 'Learn')}
              description={t(
                'home.step1Desc',
                'Take expert-led courses in video, PDF, and text formats — at your own pace.',
              )}
            />
            <StepCard
              step={2}
              icon="🎯"
              accent="green"
              title={t('home.step2Title', 'Certify')}
              description={t(
                'home.step2Desc',
                'Complete all lessons, pass the assessment, and earn a verified certificate with a public URL.',
              )}
            />
            <StepCard
              step={3}
              icon="💼"
              accent="purple"
              title={t('home.step3Title', 'Get Hired')}
              description={t(
                'home.step3Desc',
                'Showcase your skills, build your profile, and apply directly to verified companies.',
              )}
            />
          </div>
        </div>
      </section>

      {/* ================= WHY CHOOSE US ================= */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
              {t('home.featuresTitle', 'Why Choose Djibouti Skills Center?')}
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              {t(
                'home.featuresSubtitle',
                'We bridge the gap between education and employment.',
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon="📚"
              accent="blue"
              title={t('home.feature1Title', 'Learn Local Skills')}
              description={t(
                'home.feature1Desc',
                'Access high-quality courses taught by Djiboutian experts in Video, PDF, and Text formats.',
              )}
            />
            <FeatureCard
              icon="🏆"
              accent="green"
              title={t('home.feature2Title', 'Verified Certificates')}
              description={t(
                'home.feature2Desc',
                'Pass the quizzes and get a certificate with a public URL that any employer can verify.',
              )}
            />
            <FeatureCard
              icon="💼"
              accent="purple"
              title={t('home.feature3Title', 'Get Hired')}
              description={t(
                'home.feature3Desc',
                'Build your skills profile, upload your CV, and apply directly to verified local companies.',
              )}
            />
          </div>
        </div>
      </section>

      {/* ================= FEATURED COURSES ================= */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
                {t('home.featuredCourses', 'Featured Courses')}
              </h2>
              <p className="mt-2 text-gray-600">
                {t(
                  'home.featuredCoursesSubtitle',
                  'Start learning with our top-rated courses.',
                )}
              </p>
            </div>
            <Link
              to="/courses"
              className="hidden sm:block text-blue-600 font-medium hover:underline"
            >
              {t('home.viewAllCourses', 'View all courses')} →
            </Link>
          </div>

          {coursesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl bg-gray-100 animate-pulse"
                />
              ))}
            </div>
          ) : featuredCourses && featuredCourses.items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredCourses.items.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center">
              <p className="text-sm text-gray-500">
                No courses published yet — check back soon.
              </p>
            </div>
          )}

          <div className="mt-8 text-center sm:hidden">
            <Link
              to="/courses"
              className="text-blue-600 font-medium hover:underline"
            >
              {t('home.viewAllCourses', 'View all courses')} →
            </Link>
          </div>
        </div>
      </section>

      {/* ================= GET HIRED ================= */}
      <section className="py-24 bg-gradient-to-br from-emerald-50 to-teal-50 border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900">
              {t('home.getHiredTitle', 'Ready for your next opportunity?')}
            </h2>
            <p className="mt-4 text-lg text-gray-700">
              {t(
                'home.getHiredSubtitle',
                'Connect directly with verified local and international companies hiring in Djibouti.',
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon="✅"
              accent="green"
              title={t('home.hired1Title', 'Verified employers')}
              description={t(
                'home.hired1Desc',
                'Every company is manually reviewed by our admin team — no fake postings.',
              )}
            />
            <FeatureCard
              icon="📊"
              accent="blue"
              title={t('home.hired2Title', 'Skills-based matching')}
              description={t(
                'home.hired2Desc',
                'Completed courses appear on your profile so recruiters can find you instantly.',
              )}
            />
            <FeatureCard
              icon="⚡"
              accent="purple"
              title={t('home.hired3Title', 'One-click apply')}
              description={t(
                'home.hired3Desc',
                'Upload your CV once and apply to unlimited roles with a single click.',
              )}
            />
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/jobs"
              className="inline-block rounded-lg bg-emerald-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-700 transition-colors"
            >
              {t('home.viewJobs', 'Explore opportunities')} →
            </Link>
          </div>
        </div>
      </section>

      {/* ================= TEACHER CTA ================= */}
      <section className="py-20 bg-slate-900 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500 rounded-full blur-3xl opacity-20" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-500 rounded-full blur-3xl opacity-20" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div className="text-center md:text-left">
              <h2 className="text-3xl md:text-4xl font-bold text-white">
                {t('home.teacherCtaTitle', 'Share your expertise with Djibouti')}
              </h2>
              <p className="mt-4 text-lg text-slate-300 max-w-2xl">
                {t(
                  'home.teacherCtaSubtitle',
                  'Join our educator community. Create courses in video, PDF, or text — and reach thousands of learners across the country.',
                )}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-end shrink-0">
              <Link
                to="/register"
                className="rounded-lg bg-white text-slate-900 px-6 py-3 text-sm font-semibold hover:bg-gray-100 transition-colors whitespace-nowrap"
              >
                {t('home.teacherCtaButton', 'Start teaching')} →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="bg-blue-600 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            {t('home.ctaTitle', 'Ready to start your journey?')}
          </h2>
          <p className="text-blue-100 mb-8 text-lg">
            {t(
              'home.ctaSubtitle',
              'Join thousands of learners building their future in Djibouti.',
            )}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to="/register"
              className="inline-block rounded-lg bg-white px-8 py-3.5 text-base font-bold text-blue-600 shadow-sm hover:bg-gray-50 transition-colors"
            >
              {t('home.ctaButton', 'Create Free Account')}
            </Link>
            <Link
              to="/courses"
              className="inline-block rounded-lg bg-blue-700/50 backdrop-blur border border-white/20 px-8 py-3.5 text-base font-semibold text-white hover:bg-blue-700/70 transition-colors"
            >
              {t('home.browseCourses', 'Browse Courses')}
            </Link>
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="bg-slate-900 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 text-white font-bold text-lg">
                  D
                </div>
                <span className="text-base font-bold text-white">
                  Djibouti Skills Center
                </span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Learn skills. Earn certificates. Get hired in Djibouti.
              </p>
              <p className="mt-4 text-xs text-slate-500">
                🇩🇯 Made in Djibouti
              </p>
            </div>

            {/* Platform */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">Platform</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/courses" className="hover:text-white transition-colors">
                    Browse courses
                  </Link>
                </li>
                <li>
                  <Link to="/jobs" className="hover:text-white transition-colors">
                    Jobs & internships
                  </Link>
                </li>
                <li>
                  <Link
                    to="/verify-certificate"
                    className="hover:text-white transition-colors"
                  >
                    Verify a certificate
                  </Link>
                </li>
              </ul>
            </div>

            {/* For learners */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">For learners</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/dashboard" className="hover:text-white transition-colors">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/my-courses" className="hover:text-white transition-colors">
                    My courses
                  </Link>
                </li>
                <li>
                  <Link to="/certificates" className="hover:text-white transition-colors">
                    My certificates
                  </Link>
                </li>
              </ul>
            </div>

            {/* For teachers & companies */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">
                For teachers &amp; companies
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/teacher" className="hover:text-white transition-colors">
                    Teaching hub
                  </Link>
                </li>
                <li>
                  <Link to="/teacher/courses/new" className="hover:text-white transition-colors">
                    Create a course
                  </Link>
                </li>
                <li>
                  <Link to="/company" className="hover:text-white transition-colors">
                    Employer dashboard
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              © {new Date().getFullYear()} Djibouti Skills Center. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-xs text-slate-500">
              <Link to="/verify-certificate" className="hover:text-white transition-colors">
                Verify certificate
              </Link>
              <a
                href="mailto:support@djiboutiskillscenter.com"
                className="hover:text-white transition-colors"
              >
                Contact support
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// Local sub-components
// ============================================================================

function StatBlock({
  icon,
  value,
  label,
}: {
  icon: string;
  value: string;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-6 sm:p-8 text-center border-b md:border-b-0 md:border-r border-gray-100 [&:nth-child(2n)]:border-r-0 md:[&:nth-child(2n)]:border-r md:[&:last-child]:border-r-0">
      <span className="text-2xl mb-2" aria-hidden="true">
        {icon}
      </span>
      <p className="text-3xl font-bold text-slate-900 tabular-nums">{value}</p>
      <p className="text-xs sm:text-sm font-medium text-gray-500 mt-1">{label}</p>
    </div>
  );
}

function StepCard({
  step,
  icon,
  accent,
  title,
  description,
}: {
  step: number;
  icon: string;
  accent: 'blue' | 'green' | 'purple';
  title: string;
  description: string;
}) {
  const accentCls = {
    blue: 'from-blue-500 to-indigo-500',
    green: 'from-emerald-500 to-teal-500',
    purple: 'from-purple-500 to-fuchsia-500',
  }[accent];

  const badgeCls = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  }[accent];

  return (
    <div className="relative rounded-2xl border border-gray-200 bg-white p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-4">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${accentCls} text-white text-2xl shadow-sm`}
        >
          {icon}
        </div>
        <span
          className={`inline-flex items-center justify-center h-7 w-7 rounded-full border text-xs font-bold ${badgeCls}`}
        >
          {step}
        </span>
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function FeatureCard({
  icon,
  accent,
  title,
  description,
}: {
  icon: string;
  accent: 'blue' | 'green' | 'purple';
  title: string;
  description: string;
}) {
  const iconBg = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-emerald-100 text-emerald-600',
    purple: 'bg-purple-100 text-purple-600',
  }[accent];

  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow">
      <div
        className={`mx-auto w-14 h-14 rounded-xl flex items-center justify-center text-2xl mb-6 ${iconBg}`}
      >
        {icon}
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </div>
  );
}