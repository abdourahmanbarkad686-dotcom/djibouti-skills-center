export type Role = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'INSTITUTE' | 'COMPANY';
export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type LessonType = 'VIDEO' | 'TEXT' | 'PDF';
export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'DROPPED';


export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  preferredLocale: string;
  avatarUrl?: string | null;
  emailVerifiedAt?: string | null;
  createdAt?: string;
}

export interface AuthResponse {
  success: true;
  data: {
    user: AuthUser;
    accessToken: string;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface InstructorSummary {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
}

export interface CourseListItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  publishedAt: string | null;
  category: Category;
  instructor: InstructorSummary;
  enrollmentCount: number;
  moduleCount: number;
}

export interface LessonSummary {
  id: string;
  title: string;
  type: LessonType;
  durationSeconds: number | null;
  isPreview: boolean;
  position: number;
}

export interface CourseModule {
  id: string;
  title: string;
  position: number;
  lessons: LessonSummary[];
}

export interface SkillSummary {
  id: string;
  name: string;
  slug: string;
}

export interface CourseDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  publishedAt: string | null;
  category: Category;
  instructor: InstructorSummary;
  skills: SkillSummary[];
  modules: CourseModule[];
  enrollmentCount: number;
  isEnrolled: boolean;
  
}
export interface CourseDetail {
  // ... existing fields
  isEnrolled: boolean;
  averageRating: number;
  reviewCount: number;
  recentReviews: Review[];
  myReview: { rating: number; comment: string | null } | null;
}


export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CourseProgressSummary {
  percent: number;
  completedLessons: number;
  totalLessons: number;
  lastLessonId: string | null;
}

export interface EnrolledCourse {
  id: string;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  category: Category;
  instructor: InstructorSummary;
  enrolledAt: string;
  status: EnrollmentStatus;
  completedAt: string | null;
  progress: CourseProgressSummary;
}

export interface StudentProfile {
  id: string | null;
  userId: string;
  bio: string | null;
  languages: string[];
  links: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  } | null;
  cvUrl: string | null;
  careerGoal: string | null;
}

export interface ProfileData {
  user: AuthUser;
  profile: StudentProfile;
}

export type CourseStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface CategoryWithDescription {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface TeacherCourseListItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  status: CourseStatus;
  rejectionReason: string | null;
  publishedAt: string | null;
  updatedAt: string;
  category: Category;
  enrollmentCount: number;
  moduleCount: number;
}
export interface TeacherModule {
  id: string;
  title: string;
  position: number;
  lessons: TeacherLesson[];
}

export interface TeacherLesson {
  id: string;
  title: string;
  type: LessonType;
  contentUrl: string | null;
  contentText: string | null;
  durationSeconds: number | null;
  position: number;
  isPreview: boolean;
}

export interface TeacherCourseDetail extends TeacherCourseListItem {
  createdAt: string;
  instructor: { id: string };
  modules: TeacherModule[];
  skills: SkillSummary[];
}
export interface LearningLesson {
  id: string;
  title: string;
  type: LessonType;
  contentUrl: string | null;
  contentText: string | null;
  durationSeconds: number | null;
  position: number;
  isPreview: boolean;
  isCompleted: boolean;
}

export interface LearningModule {
  id: string;
  title: string;
  position: number;
  lessons: LearningLesson[];
}

export interface LearningCourse {
  id: string;
  slug: string;
  title: string;
  category: string;
  instructor: string;
  level: CourseLevel;
  language: string;
}

export interface LearningProgress {
  completedLessons: number;
  totalLessons: number;
  percent: number;
  lastLessonId: string | null;
  completedLessonIds: string[];
  suggestedLessonId: string | null;
}

export interface LearningEnrollment {
  id: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  completedAt: string | null;
  certificateId: string | null;
  certificateNumber: string | null;
}

export interface LearnContent {
  course: LearningCourse;
  modules: LearningModule[];
  progress: LearningProgress;
  enrollment: LearningEnrollment;
    quizzes?: CourseQuizStatus[];
  lessonsComplete?: boolean;
}

export interface LessonProgressResult {
  completedLessons: number;
  totalLessons: number;
  percent: number;
  lastLessonId: string | null;
  enrollmentStatus: EnrollmentStatus;
  certificateId?: string | null;
}
// ---------- Admin ----------
export interface AdminMetrics {
  usersTotal: number;
  usersByRole: Record<string, number>;
  coursesByStatus: Record<string, number>;
  enrollmentsTotal: number;
  certificatesTotal: number;
  pendingCount: number;
  recentUsers: number;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    fullName: string;
    email: string;
  };
}

export interface AdminDashboardData {
  metrics: AdminMetrics;
  recentActivity: AuditLogEntry[];
}

export interface AdminCourseListItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  status: CourseStatus;
  rejectionReason: string | null;
  publishedAt: string | null;
  updatedAt: string;
  category: Category;
  instructor: {
    id: string;
    fullName: string;
    email: string;
  };
  enrollmentCount: number;
  moduleCount: number;
}

export interface AdminCourseDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  status: CourseStatus;
  rejectionReason: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: CategoryWithDescription;
  instructor: {
    id: string;
    fullName: string;
    email: string;
  };
  skills: SkillSummary[];
  modules: TeacherModule[];
  enrollmentCount: number;
}
export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  avatarUrl: string | null;
  createdAt: string;
  emailVerifiedAt: string | null;
  enrollmentCount: number;
  courseCount: number;
}
export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  courseCount: number;
}

export interface AdminSkill {
  id: string;
  name: string;
  slug: string;
  courseCount: number;
}
// ---------- Certificates ----------
export type CertificateStatus = 'VALID' | 'REVOKED';

export interface CertificateListItem {
  id: string;
  number: string;
  issuedAt: string;
  status: CertificateStatus;
  course: {
    id: string;
    slug: string;
    title: string;
    level: CourseLevel;
    language: string;
    category: string;
  };
}

export interface CertificateDetail {
  id: string;
  number: string;
  issuedAt: string;
  status: CertificateStatus;
  issuerName: string;
  student: {
    id: string;
    fullName: string;
    email: string;
  };
  course: {
    id: string;
    slug: string;
    title: string;
    level: CourseLevel;
    language: string;
    category: string;
    instructor: string;
  };
}

export interface VerifyResult {
  valid: boolean;
  reason?: string;
  certificate: {
    number: string;
    status: CertificateStatus;
    issuedAt: string;
    studentName?: string;
    courseTitle?: string;
    issuerName?: string;
  };
}

export interface AdminCertificateListItem {
  id: string;
  number: string;
  issuedAt: string;
  status: CertificateStatus;
  student: {
    id: string;
    fullName: string;
    email: string;
  };
  course: {
    id: string;
    title: string;
  };
}
// ---------- Career ----------
export type JobType = 'JOB' | 'INTERNSHIP';
export type JobLevel = 'ENTRY' | 'MID' | 'SENIOR' | 'LEAD';
export type JobStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
export type ApplicationStatus =
  | 'PENDING'
  | 'REVIEWED'
  | 'SHORTLISTED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface JobCompanySummary {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  location: string | null;
  industry: string | null;
}

export interface JobListItem {
  id: string;
  title: string;
  type: JobType;
  level: JobLevel;
  location: string | null;
  isRemote: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  deadline: string | null;
  publishedAt: string | null;
  company: JobCompanySummary;
  applicationCount: number;
}

export interface JobDetail {
  id: string;
  title: string;
  description: string;
  requirements: string | null;
  type: JobType;
  level: JobLevel;
  location: string | null;
  isRemote: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  deadline: string | null;
  status: JobStatus;
  publishedAt: string | null;
  company: JobCompanySummary & {
    website: string | null;
    size: string | null;
    description: string | null;
  };
  applicationCount: number;
}

export interface JobApplication {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  job: {
    id: string;
    title: string;
    type: JobType;
    level: JobLevel;
    status: JobStatus;
    location: string | null;
    isRemote: boolean;
    company: {
      id: string;
      name: string;
      slug: string;
      logoUrl: string | null;
    };
  };
}

export interface StudentSkillRow {
  id: string;
  source: 'COURSE' | 'MANUAL' | 'CERTIFICATE';
  addedAt: string;
  skill: { id: string; name: string; slug: string };
  course: { id: string; slug: string; title: string } | null;
}
// ---------- Company ----------
export interface CompanyInfo {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  location: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyJobListItem {
  id: string;
  title: string;
  type: JobType;
  level: JobLevel;
  status: JobStatus;
  location: string | null;
  isRemote: boolean;
  publishedAt: string | null;
  updatedAt: string;
  applicationCount: number;
}

export interface CompanyApplicant {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  coverLetter: string | null;
  cvUrl: string | null;
  companyNote: string | null;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl: string | null;
    skills: Array<{ id: string; name: string }>;
    certificates: Array<{ id: string; number: string; courseTitle: string }>;
  };
}
// ---------- Admin: Companies ----------
export interface AdminCompanyListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  website: string | null;
  industry: string | null;
  location: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  jobCount: number;
  owner: {
    id: string;
    email: string;
    fullName: string;
    status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  };
}
// ---------- Search ----------
export interface SearchCourseResult {
  id: string;
  slug: string;
  title: string;
  level: CourseLevel;
  thumbnailUrl: string | null;
  category: string;
  instructor: string;
  enrollmentCount: number;
}

export interface SearchJobResult {
  id: string;
  title: string;
  type: JobType;
  level: JobLevel;
  location: string | null;
  isRemote: boolean;
  company: string;
}

export interface SearchSkillResult {
  id: string;
  name: string;
  slug: string;
  courseCount: number;
}

export interface SearchResults {
  query: string;
  courses: SearchCourseResult[];
  jobs: SearchJobResult[];
  skills: SearchSkillResult[];
  total: number;
}
// ---------- Notifications ----------
export type NotificationType =
  | 'COURSE_APPROVED'
  | 'COURSE_REJECTED'
  | 'APPLICATION_STATUS_CHANGED'
  | 'CERTIFICATE_ISSUED'
  | 'COMPANY_VERIFIED'
  | 'COMPANY_REJECTED';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  url: string | null;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}
export interface CourseListItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  publishedAt: string | null;
  category: Category;
  instructor: InstructorSummary;
  enrollmentCount: number;
  moduleCount: number;
  averageRating: number;
  reviewCount: number;
}
// ---------- Reviews ----------
export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt?: string;
  user: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
}

export interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  course: {
    id: string;
    title: string;
    slug: string;
  };
}
// ---------- Analytics ----------
export interface TrendPoint {
  date: string;
  count: number;
}

export interface TeacherAnalyticsCourse {
  id: string;
  slug: string;
  title: string;
  status: CourseStatus;
  level: CourseLevel;
  publishedAt: string | null;
  enrollments: number;
  completed: number;
  averageRating: number;
  reviewCount: number;
  completionRate: number;
}

export interface TeacherAnalyticsOverview {
  courses: TeacherAnalyticsCourse[];
  totals: {
    courses: number;
    published: number;
    enrollments: number;
    completed: number;
    completionRate: number;
    averageRating: number;
    reviewCount: number;
  };
}

export interface TeacherLessonStat {
  id: string;
  title: string;
  moduleTitle: string;
  modulePosition: number;
  lessonPosition: number;
  completions: number;
  completionRate: number;
}

export interface TeacherRecentEnrollment {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  enrolledAt: string;
  status: EnrollmentStatus;
}

export interface TeacherCourseAnalytics {
  course: {
    id: string;
    slug: string;
    title: string;
    status: CourseStatus;
    level: CourseLevel;
    publishedAt: string | null;
  };
  summary: {
    enrollments: number;
    completed: number;
    averageRating: number;
    reviewCount: number;
    completionRate: number;
  };
  enrollmentTrend: TrendPoint[];
  lessonStats: TeacherLessonStat[];
  recentEnrollments: TeacherRecentEnrollment[];
}

export interface AdminAnalyticsOverview {
  totals: {
    users: number;
    courses: number;
    enrollments: number;
    certificates: number;
    jobs: number;
    applications: number;
  };
  usersByRole: Record<string, number>;
  coursesByStatus: Record<string, number>;
  trends: {
    newUsers: TrendPoint[];
    enrollments: TrendPoint[];
    applications: TrendPoint[];
  };
  topCategories: Array<{ id: string; name: string; courseCount: number }>;
}
// ============================================================================
// Quiz
// ============================================================================

export interface TeacherQuizListItem {
  id: string;
  courseId: string;
  title: string;
  passingScore: number;
  maxAttempts: number;
  createdAt: string;
  _count?: {
    questions: number;
    attempts: number;
  };
}

export interface TeacherQuestionOption {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
  position: number;
}

export interface TeacherQuestion {
  id: string;
  quizId: string;
  text: string;
  position: number;
  options: TeacherQuestionOption[];
}

export interface TeacherQuizDetail extends TeacherQuizListItem {
  course: {
    id: string;
    instructorId: string;
    title: string;
  };
  questions: TeacherQuestion[];
}

export interface StudentQuizOption {
  id: string;
  text: string;
}

export interface StudentQuizQuestion {
  id: string;
  quizId: string;
  text: string;
  position: number;
  options: StudentQuizOption[];
}

export interface StudentQuizAttempt {
  id: string;
  score: number;
  passed: boolean;
  submittedAt: string;
}

export interface StudentQuizTake {
  quiz: {
    id: string;
    title: string;
    passingScore: number;
    maxAttempts: number;
    courseId: string;
    courseTitle: string;
    courseSlug: string;
    questions: StudentQuizQuestion[];
  };
  attempts: StudentQuizAttempt[];
  alreadyPassed: boolean;
  remainingAttempts: number;
  canTake: boolean;
}

export interface QuizAttemptResult {
  attempt: {
    id: string;
    score: number;
    passed: boolean;
    submittedAt: string;
  };
  correctAnswers: Record<string, string>;
  certificate: { id: string; number: string } | null;
}

export interface QuizAnswerInput {
  questionId: string;
  optionId: string;
}
export interface CourseQuizStatus {
  id: string;
  title: string;
  passingScore: number;
  maxAttempts: number;
  questionCount: number;
  hasPassed: boolean;
  attemptsUsed: number;
  remainingAttempts: number;
  bestScore: number | null;
  canTake: boolean;
}