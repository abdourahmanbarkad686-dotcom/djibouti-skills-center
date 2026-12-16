import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type {
  AuthUser,
  AuthResponse,
  ApiError,
  CourseListItem,
  CourseDetail,
  CourseLevel,
  EnrolledCourse,
  PaginationMeta,
  ProfileData,
  CategoryWithDescription,
  TeacherCourseListItem,
  TeacherCourseDetail,
  TeacherModule,
  TeacherLesson,
  LearnContent,
  LessonProgressResult,
  CertificateListItem,
  CertificateDetail,
  VerifyResult,
  AdminCertificateListItem,
  JobListItem,
  JobDetail,
  JobApplication,
  JobLevel,
  JobType,
  StudentSkillRow,
  SearchResults,
  AppNotification,
  Review,
  AdminReview,
  AdminCategory,
  AdminSkill,
  AdminUser,
  AdminCompanyListItem,
  CompanyInfo,
  CompanyJobListItem,
  CompanyApplicant,
  TeacherAnalyticsOverview,
  TeacherCourseAnalytics,
  AdminAnalyticsOverview,
  AdminDashboardData,
  AdminCourseListItem,
  AdminCourseDetail,
  AuditLogEntry,
    TeacherQuizListItem,
  TeacherQuizDetail,
  TeacherQuestion,
  TeacherQuestionOption,
  StudentQuizTake,
  QuizAttemptResult,
  QuizAnswerInput,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export { API_BASE_URL };

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ---------- Access token kept in memory only ----------
let accessToken: string | null = null;
let onAuthFailure: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAuthFailureHandler(handler: () => void): void {
  onAuthFailure = handler;
}

// ---------- Request interceptor: attach access token ----------
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// ---------- Response interceptor: refresh on 401, retry once ----------
interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

interface RefreshResponse {
  success: true;
  data: {
    authenticated: boolean;
    user?: AuthUser;
    accessToken?: string;
  };
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const { data } = await axios.post<RefreshResponse>(
      `${API_BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    );
    if (!data.data.authenticated || !data.data.accessToken) return null;
    accessToken = data.data.accessToken;
    return accessToken;
  } catch {
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as RetryConfig | undefined;
    const url = original?.url ?? '';

    // CRITICAL: never retry the refresh endpoint itself — that causes an
    // infinite loop (401 → refresh → 401 → refresh → ...)
    const isRefreshCall = url.includes('/auth/refresh');
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/logout');

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isRefreshCall &&
      !isAuthEndpoint
    ) {
      original._retry = true;

      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });

      const newToken = await refreshPromise;

      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      }

      accessToken = null;
      onAuthFailure?.();
    }

    return Promise.reject(error);
  },
);

// ---------- Auth ----------
export const authApi = {
  async register(input: {
    email: string;
    password: string;
    fullName: string;
    role: 'STUDENT' | 'TEACHER';
  }): Promise<{ user: AuthUser; accessToken: string }> {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', input);
    setAccessToken(data.data.accessToken);
    return data.data;
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; accessToken: string }> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', input);
    setAccessToken(data.data.accessToken);
    return data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
    setAccessToken(null);
  },

  async me(): Promise<AuthUser> {
    const { data } = await apiClient.get<{ success: true; data: { user: AuthUser } }>(
      '/auth/me',
    );
    return data.data.user;
  },

  /**
   * Refresh the access token. Returns null when the user is not authenticated.
   * Backend always returns 200 — with authenticated: false when there's no session.
   */
  async refresh(): Promise<{ user: AuthUser; accessToken: string } | null> {
    const { data } = await apiClient.post<RefreshResponse>('/auth/refresh');
    if (!data.data.authenticated || !data.data.user || !data.data.accessToken) {
      return null;
    }
    setAccessToken(data.data.accessToken);
    return { user: data.data.user, accessToken: data.data.accessToken };
  },

  async updateLocale(preferredLocale: string): Promise<{ preferredLocale: string }> {
    const { data } = await apiClient.patch<{
      success: true;
      data: { preferredLocale: string };
    }>('/auth/locale', { preferredLocale });
    return data.data;
  },
};

// ---------- Courses (public) ----------
export const courseApi = {
  async list(params: {
    q?: string;
    category?: string;
    level?: CourseLevel;
    language?: string;
    page?: number;
    limit?: number;
    sort?: 'newest' | 'popular' | 'title';
  }): Promise<{ items: CourseListItem[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: CourseListItem[];
      meta: PaginationMeta;
    }>('/courses', { params });
    return { items: data.data, meta: data.meta };
  },

  async getBySlug(slug: string): Promise<CourseDetail> {
    const { data } = await apiClient.get<{ success: true; data: CourseDetail }>(
      `/courses/${slug}`,
    );
    return data.data;
  },

  async enroll(courseId: string): Promise<void> {
    await apiClient.post(`/courses/${courseId}/enroll`);
  },

  async unenroll(courseId: string): Promise<void> {
    await apiClient.delete(`/courses/${courseId}/enroll`);
  },
};

// ---------- Categories (public) ----------
export const categoriesApi = {
  async list(): Promise<CategoryWithDescription[]> {
    const { data } = await apiClient.get<{ success: true; data: CategoryWithDescription[] }>(
      '/categories',
    );
    return data.data;
  },
};

// ---------- Student ----------
export const studentApi = {
  async myCourses(): Promise<EnrolledCourse[]> {
    const { data } = await apiClient.get<{ success: true; data: EnrolledCourse[] }>(
      '/student/courses',
    );
    return data.data;
  },

  async getProfile(): Promise<ProfileData> {
    const { data } = await apiClient.get<{ success: true; data: ProfileData }>(
      '/student/profile',
    );
    return data.data;
  },

  async updateProfile(input: {
    fullName?: string;
    bio?: string;
    careerGoal?: string;
    languages?: string[];
    links?: { github?: string; linkedin?: string; portfolio?: string };
    cvUrl?: string;
  }): Promise<ProfileData> {
    const { data } = await apiClient.patch<{ success: true; data: ProfileData }>(
      '/student/profile',
      input,
    );
    return data.data;
  },
};

// ---------- Teacher ----------
export interface CreateCoursePayload {
  title: string;
  description: string;
  categoryId: string;
  level: CourseLevel;
  language: 'en' | 'fr' | 'ar' | 'so';
  thumbnailUrl?: string;
}

export const teacherApi = {
  async listCourses(): Promise<TeacherCourseListItem[]> {
    const { data } = await apiClient.get<{ success: true; data: TeacherCourseListItem[] }>(
      '/teacher/courses',
    );
    return data.data;
  },

  async getCourse(courseId: string): Promise<TeacherCourseDetail> {
    const { data } = await apiClient.get<{ success: true; data: TeacherCourseDetail }>(
      `/teacher/courses/${courseId}`,
    );
    return data.data;
  },

  async createCourse(payload: CreateCoursePayload): Promise<TeacherCourseListItem> {
    const { data } = await apiClient.post<{ success: true; data: TeacherCourseListItem }>(
      '/teacher/courses',
      payload,
    );
    return data.data;
  },

  async updateCourse(
    courseId: string,
    payload: Partial<CreateCoursePayload>,
  ): Promise<TeacherCourseListItem> {
    const { data } = await apiClient.patch<{ success: true; data: TeacherCourseListItem }>(
      `/teacher/courses/${courseId}`,
      payload,
    );
    return data.data;
  },

  async deleteCourse(courseId: string): Promise<void> {
    await apiClient.delete(`/teacher/courses/${courseId}`);
  },

  async submitCourse(courseId: string): Promise<TeacherCourseListItem> {
    const { data } = await apiClient.post<{ success: true; data: TeacherCourseListItem }>(
      `/teacher/courses/${courseId}/submit`,
    );
    return data.data;
  },

  async createModule(courseId: string, title: string): Promise<TeacherModule> {
    const { data } = await apiClient.post<{ success: true; data: TeacherModule }>(
      `/teacher/courses/${courseId}/modules`,
      { title },
    );
    return data.data;
  },

  async updateModule(moduleId: string, title: string): Promise<TeacherModule> {
    const { data } = await apiClient.patch<{ success: true; data: TeacherModule }>(
      `/teacher/modules/${moduleId}`,
      { title },
    );
    return data.data;
  },

  async deleteModule(moduleId: string): Promise<void> {
    await apiClient.delete(`/teacher/modules/${moduleId}`);
  },

  async reorderModules(courseId: string, moduleIds: string[]): Promise<void> {
    await apiClient.post(`/teacher/courses/${courseId}/modules/reorder`, { moduleIds });
  },

  async createLesson(
    moduleId: string,
    payload: {
      type: 'VIDEO' | 'TEXT' | 'PDF';
      title: string;
      contentUrl?: string;
      contentText?: string;
      durationSeconds?: number;
      isPreview?: boolean;
    },
  ): Promise<TeacherLesson> {
    const { data } = await apiClient.post<{ success: true; data: TeacherLesson }>(
      `/teacher/modules/${moduleId}/lessons`,
      payload,
    );
    return data.data;
  },

  async updateLesson(
    lessonId: string,
    payload: {
      title?: string;
      contentUrl?: string;
      contentText?: string;
      durationSeconds?: number;
      isPreview?: boolean;
    },
  ): Promise<TeacherLesson> {
    const { data } = await apiClient.patch<{ success: true; data: TeacherLesson }>(
      `/teacher/lessons/${lessonId}`,
      payload,
    );
    return data.data;
  },

  async deleteLesson(lessonId: string): Promise<void> {
    await apiClient.delete(`/teacher/lessons/${lessonId}`);
  },

  async reorderLessons(moduleId: string, lessonIds: string[]): Promise<void> {
    await apiClient.post(`/teacher/modules/${moduleId}/lessons/reorder`, { lessonIds });
  },
};

// ---------- Learning ----------
export const learningApi = {
  async getLearnContent(courseId: string): Promise<LearnContent> {
    const { data } = await apiClient.get<{ success: true; data: LearnContent }>(
      `/courses/${courseId}/learn`,
    );
    return data.data;
  },

  async getProgress(courseId: string): Promise<LessonProgressResult> {
    const { data } = await apiClient.get<{ success: true; data: LessonProgressResult }>(
      `/courses/${courseId}/progress`,
    );
    return data.data;
  },

  async markComplete(lessonId: string): Promise<LessonProgressResult> {
    const { data } = await apiClient.post<{ success: true; data: LessonProgressResult }>(
      `/lessons/${lessonId}/progress`,
    );
    return data.data;
  },

  async markIncomplete(lessonId: string): Promise<LessonProgressResult> {
    const { data } = await apiClient.delete<{ success: true; data: LessonProgressResult }>(
      `/lessons/${lessonId}/progress`,
    );
    return data.data;
  },
};

// ---------- Certificates ----------
export const certificateApi = {
  async listMine(): Promise<CertificateListItem[]> {
    const { data } = await apiClient.get<{ success: true; data: CertificateListItem[] }>(
      '/certificates',
    );
    return data.data;
  },

  async getById(id: string): Promise<CertificateDetail> {
    const { data } = await apiClient.get<{ success: true; data: CertificateDetail }>(
      `/certificates/${id}`,
    );
    return data.data;
  },

  async verify(number: string): Promise<VerifyResult> {
    const { data } = await apiClient.get<{ success: true; data: VerifyResult }>(
      `/certificates/verify/${encodeURIComponent(number)}`,
    );
    return data.data;
  },
};

// ---------- Admin Certificates ----------
export const adminCertificateApi = {
  async list(params: {
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: AdminCertificateListItem[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: AdminCertificateListItem[];
      meta: PaginationMeta;
    }>('/admin/certificates', { params });
    return { items: data.data, meta: data.meta };
  },

  async revoke(certificateId: string): Promise<void> {
    await apiClient.post(`/admin/certificates/${certificateId}/revoke`);
  },
};

// ---------- Career (public) ----------
export const careerApi = {
  async listJobs(params: {
    q?: string;
    type?: JobType;
    level?: JobLevel;
    remote?: 'true' | 'false';
    company?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: JobListItem[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: JobListItem[];
      meta: PaginationMeta;
    }>('/jobs', { params });
    return { items: data.data, meta: data.meta };
  },

  async getJob(id: string): Promise<JobDetail> {
    const { data } = await apiClient.get<{ success: true; data: JobDetail }>(
      `/jobs/${id}`,
    );
    return data.data;
  },

  async apply(jobId: string, input: { coverLetter: string; cvUrl?: string }): Promise<void> {
    await apiClient.post(`/jobs/${jobId}/apply`, input);
  },
};

// ---------- Career (student) ----------
export const studentCareerApi = {
  async listMyApplications(): Promise<JobApplication[]> {
    const { data } = await apiClient.get<{ success: true; data: JobApplication[] }>(
      '/student/applications',
    );
    return data.data;
  },

  async withdraw(applicationId: string): Promise<void> {
    await apiClient.delete(`/student/applications/${applicationId}`);
  },

  async listMySkills(): Promise<StudentSkillRow[]> {
    const { data } = await apiClient.get<{ success: true; data: StudentSkillRow[] }>(
      '/student/skills',
    );
    return data.data;
  },

  async addSkill(skillId: string): Promise<void> {
    await apiClient.post('/student/skills', { skillId });
  },

  async removeSkill(skillId: string): Promise<void> {
    await apiClient.delete(`/student/skills/${skillId}`);
  },
};

// ---------- Public skills ----------
export const skillsApi = {
  async listAll(): Promise<Array<{ id: string; name: string; slug: string }>> {
    const { data } = await apiClient.get<{
      success: true;
      data: Array<{ id: string; name: string; slug: string }>;
    }>('/skills');
    return data.data;
  },
};

// ---------- Admin ----------
export const adminApi = {
  async dashboard(): Promise<AdminDashboardData> {
    const { data } = await apiClient.get<{ success: true; data: AdminDashboardData }>(
      '/admin/dashboard',
    );
    return data.data;
  },

  async listPendingCourses(): Promise<AdminCourseListItem[]> {
    const { data } = await apiClient.get<{ success: true; data: AdminCourseListItem[] }>(
      '/admin/courses/pending',
    );
    return data.data;
  },

  async getCourse(courseId: string): Promise<AdminCourseDetail> {
    const { data } = await apiClient.get<{ success: true; data: AdminCourseDetail }>(
      `/admin/courses/${courseId}`,
    );
    return data.data;
  },

  async approveCourse(courseId: string): Promise<void> {
    await apiClient.post(`/admin/courses/${courseId}/approve`);
  },

  async rejectCourse(courseId: string, reason: string): Promise<void> {
    await apiClient.post(`/admin/courses/${courseId}/reject`, { reason });
  },

  async listUsers(params: {
    role?: string;
    status?: string;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: AdminUser[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: AdminUser[];
      meta: PaginationMeta;
    }>('/admin/users', { params });
    return { items: data.data, meta: data.meta };
  },

  async updateUserStatus(
    userId: string,
    status: 'ACTIVE' | 'SUSPENDED',
  ): Promise<AdminUser> {
    const { data } = await apiClient.patch<{ success: true; data: AdminUser }>(
      `/admin/users/${userId}/status`,
      { status },
    );
    return data.data;
  },

  async listCategories(): Promise<AdminCategory[]> {
    const { data } = await apiClient.get<{ success: true; data: AdminCategory[] }>(
      '/admin/categories',
    );
    return data.data;
  },

  async createCategory(input: { name: string; description?: string }): Promise<AdminCategory> {
    const { data } = await apiClient.post<{ success: true; data: AdminCategory }>(
      '/admin/categories',
      input,
    );
    return data.data;
  },

  async updateCategory(
    categoryId: string,
    input: { name?: string; description?: string },
  ): Promise<AdminCategory> {
    const { data } = await apiClient.patch<{ success: true; data: AdminCategory }>(
      `/admin/categories/${categoryId}`,
      input,
    );
    return data.data;
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await apiClient.delete(`/admin/categories/${categoryId}`);
  },

  async listSkills(): Promise<AdminSkill[]> {
    const { data } = await apiClient.get<{ success: true; data: AdminSkill[] }>(
      '/admin/skills',
    );
    return data.data;
  },

  async createSkill(input: { name: string }): Promise<AdminSkill> {
    const { data } = await apiClient.post<{ success: true; data: AdminSkill }>(
      '/admin/skills',
      input,
    );
    return data.data;
  },

  async updateSkill(skillId: string, input: { name: string }): Promise<AdminSkill> {
    const { data } = await apiClient.patch<{ success: true; data: AdminSkill }>(
      `/admin/skills/${skillId}`,
      input,
    );
    return data.data;
  },

  async deleteSkill(skillId: string): Promise<void> {
    await apiClient.delete(`/admin/skills/${skillId}`);
  },

  async listAuditLogs(params: {
    action?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: AuditLogEntry[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: AuditLogEntry[];
      meta: PaginationMeta;
    }>('/admin/audit-logs', { params });
    return { items: data.data, meta: data.meta };
  },
};

// ---------- Admin: Companies ----------
export const adminCompanyApi = {
  async list(params?: {
    verified?: 'true' | 'false';
    page?: number;
    limit?: number;
  }): Promise<{ items: AdminCompanyListItem[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: AdminCompanyListItem[];
      meta: PaginationMeta;
    }>('/admin/companies', { params });
    return { items: data.data, meta: data.meta };
  },

  async verify(companyId: string): Promise<void> {
    await apiClient.post(`/admin/companies/${companyId}/verify`);
  },

  async reject(companyId: string, reason: string): Promise<void> {
    await apiClient.post(`/admin/companies/${companyId}/reject`, { reason });
  },
};

// ---------- Company ----------
export const companyApi = {
  async getMyCompany(): Promise<CompanyInfo | null> {
    const { data } = await apiClient.get<{ success: true; data: CompanyInfo | null }>(
      '/company/me',
    );
    return data.data;
  },

  async upsertProfile(input: {
    name: string;
    description?: string;
    logoUrl?: string;
    website?: string;
    industry?: string;
    size?: '1-10' | '11-50' | '51-200' | '201-500' | '500+';
    location?: string;
  }): Promise<CompanyInfo> {
    const { data } = await apiClient.put<{ success: true; data: CompanyInfo }>(
      '/company/profile',
      input,
    );
    return data.data;
  },

  async listMyJobs(): Promise<CompanyJobListItem[]> {
    const { data } = await apiClient.get<{ success: true; data: CompanyJobListItem[] }>(
      '/company/jobs',
    );
    return data.data;
  },

  async createJob(input: {
    title: string;
    description: string;
    requirements?: string;
    type: JobType;
    level: JobLevel;
    location?: string;
    isRemote: boolean;
    salaryMin?: number;
    salaryMax?: number;
    currency?: string;
    deadline?: string;
  }): Promise<CompanyJobListItem> {
    const { data } = await apiClient.post<{ success: true; data: CompanyJobListItem }>(
      '/company/jobs',
      input,
    );
    return data.data;
  },

  async closeJob(jobId: string): Promise<void> {
    await apiClient.post(`/company/jobs/${jobId}/close`);
  },

  async deleteJob(jobId: string): Promise<void> {
    await apiClient.delete(`/company/jobs/${jobId}`);
  },

  async listJobApplications(jobId: string): Promise<CompanyApplicant[]> {
    const { data } = await apiClient.get<{ success: true; data: CompanyApplicant[] }>(
      `/company/jobs/${jobId}/applications`,
    );
    return data.data;
  },

  async updateApplicationStatus(
    applicationId: string,
    input: { status: string; companyNote?: string },
  ): Promise<void> {
    await apiClient.patch(`/company/applications/${applicationId}/status`, input);
  },
};

// ---------- Analytics ----------
export const analyticsApi = {
  async teacherOverview(): Promise<TeacherAnalyticsOverview> {
    const { data } = await apiClient.get<{ success: true; data: TeacherAnalyticsOverview }>(
      '/teacher/analytics',
    );
    return data.data;
  },

  async teacherCourse(courseId: string): Promise<TeacherCourseAnalytics> {
    const { data } = await apiClient.get<{ success: true; data: TeacherCourseAnalytics }>(
      `/teacher/analytics/courses/${courseId}`,
    );
    return data.data;
  },

  async adminOverview(): Promise<AdminAnalyticsOverview> {
    const { data } = await apiClient.get<{ success: true; data: AdminAnalyticsOverview }>(
      '/admin/analytics',
    );
    return data.data;
  },
};

// ---------- Search ----------
export const searchApi = {
  async query(q: string): Promise<SearchResults> {
    const { data } = await apiClient.get<{ success: true; data: SearchResults }>(
      '/search',
      { params: { q } },
    );
    return data.data;
  },
};

// ---------- Notifications ----------
export const notificationsApi = {
  async list(limit = 50): Promise<AppNotification[]> {
    const { data } = await apiClient.get<{ success: true; data: AppNotification[] }>(
      '/notifications',
      { params: { limit } },
    );
    return data.data;
  },

  async unreadCount(): Promise<{ count: number }> {
    const { data } = await apiClient.get<{
      success: true;
      data: { count: number };
    }>('/notifications/unread-count');
    return data.data;
  },

  async markRead(id: string): Promise<void> {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await apiClient.post('/notifications/mark-all-read');
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/notifications/${id}`);
  },
};

// ---------- Reviews ----------
export const reviewsApi = {
  async listForCourse(
    courseId: string,
    params?: { page?: number; limit?: number },
  ): Promise<{ items: Review[]; meta: PaginationMeta; averageRating: number }> {
    const { data } = await apiClient.get<{
      success: true;
      data: Review[];
      meta: PaginationMeta;
      averageRating: number;
    }>(`/courses/${courseId}/reviews`, { params });
    return { items: data.data, meta: data.meta, averageRating: data.averageRating };
  },

  async createOrUpdate(
    courseId: string,
    input: { rating: number; comment?: string },
  ): Promise<Review> {
    const { data } = await apiClient.post<{ success: true; data: Review }>(
      `/courses/${courseId}/reviews`,
      input,
    );
    return data.data;
  },

  async deleteOwn(reviewId: string): Promise<void> {
    await apiClient.delete(`/reviews/${reviewId}`);
  },
};

// ---------- Admin Reviews ----------
export const adminReviewsApi = {
  async list(params: {
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: AdminReview[]; meta: PaginationMeta }> {
    const { data } = await apiClient.get<{
      success: true;
      data: AdminReview[];
      meta: PaginationMeta;
    }>('/admin/reviews', { params });
    return { items: data.data, meta: data.meta };
  },

  async delete(reviewId: string): Promise<void> {
    await apiClient.delete(`/admin/reviews/${reviewId}`);
  },
};
// ---------- Quiz ----------
export const quizApi = {
  // ===== Teacher — quiz CRUD =====
  async listForCourse(courseId: string): Promise<TeacherQuizListItem[]> {
    const { data } = await apiClient.get<{ success: true; data: TeacherQuizListItem[] }>(
      `/courses/${courseId}/quizzes`,
    );
    return data.data;
  },

  async getForTeacher(quizId: string): Promise<TeacherQuizDetail> {
    const { data } = await apiClient.get<{ success: true; data: TeacherQuizDetail }>(
      `/teacher/quizzes/${quizId}`,
    );
    return data.data;
  },

  async create(
    courseId: string,
    input: { title: string; passingScore: number; maxAttempts: number },
  ): Promise<TeacherQuizListItem> {
    const { data } = await apiClient.post<{ success: true; data: TeacherQuizListItem }>(
      `/courses/${courseId}/quizzes`,
      input,
    );
    return data.data;
  },

  async update(
    quizId: string,
    input: Partial<{ title: string; passingScore: number; maxAttempts: number }>,
  ): Promise<TeacherQuizListItem> {
    const { data } = await apiClient.patch<{ success: true; data: TeacherQuizListItem }>(
      `/teacher/quizzes/${quizId}`,
      input,
    );
    return data.data;
  },

  async remove(quizId: string): Promise<void> {
    await apiClient.delete(`/teacher/quizzes/${quizId}`);
  },

  // ===== Teacher — questions =====
  async addQuestion(quizId: string, text: string): Promise<TeacherQuestion> {
    const { data } = await apiClient.post<{ success: true; data: TeacherQuestion }>(
      `/teacher/quizzes/${quizId}/questions`,
      { text },
    );
    return data.data;
  },

  async updateQuestion(questionId: string, text: string): Promise<TeacherQuestion> {
    const { data } = await apiClient.patch<{ success: true; data: TeacherQuestion }>(
      `/teacher/questions/${questionId}`,
      { text },
    );
    return data.data;
  },

  async removeQuestion(questionId: string): Promise<void> {
    await apiClient.delete(`/teacher/questions/${questionId}`);
  },

  // ===== Teacher — options =====
  async addOption(
    questionId: string,
    input: { text: string; isCorrect: boolean },
  ): Promise<TeacherQuestionOption> {
    const { data } = await apiClient.post<{ success: true; data: TeacherQuestionOption }>(
      `/teacher/questions/${questionId}/options`,
      input,
    );
    return data.data;
  },

  async updateOption(
    optionId: string,
    input: { text?: string; isCorrect?: boolean },
  ): Promise<TeacherQuestionOption> {
    const { data } = await apiClient.patch<{ success: true; data: TeacherQuestionOption }>(
      `/teacher/options/${optionId}`,
      input,
    );
    return data.data;
  },

  async removeOption(optionId: string): Promise<void> {
    await apiClient.delete(`/teacher/options/${optionId}`);
  },

  // ===== Student — take quiz =====
  async getForStudent(quizId: string): Promise<StudentQuizTake> {
    const { data } = await apiClient.get<{ success: true; data: StudentQuizTake }>(
      `/quizzes/${quizId}/take`,
    );
    return data.data;
  },

  async submitAttempt(
    quizId: string,
    answers: QuizAnswerInput[],
  ): Promise<QuizAttemptResult> {
    const { data } = await apiClient.post<{ success: true; data: QuizAttemptResult }>(
      `/quizzes/${quizId}/attempts`,
      { answers },
    );
    return data.data;
  },
};