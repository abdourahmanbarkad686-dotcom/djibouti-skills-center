import { AppError } from '../../utils/AppError.js';
import { writeAudit } from '../../utils/audit.js';
import { adminRepository } from './admin.repository.js';
import { createNotification } from '../notifications/notifications.service.js';
import type {
  ListCoursesQuery,
  ListUsersQuery,
  CreateCategoryInput,
  UpdateCategoryInput,
  CreateSkillInput,
  UpdateSkillInput,
  ListAuditLogsQuery,
} from './admin.schemas.js';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const adminService = {
  // ---------- Dashboard ----------
  async getDashboard() {
    const [counts, activity] = await Promise.all([
      adminRepository.dashboardCounts(),
      adminRepository.recentActivity(10),
    ]);

    return {
      metrics: counts,
      recentActivity: activity.map((a) => ({
        id: a.id,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        metadata: a.metadata,
        createdAt: a.createdAt,
        actor: a.actor,
      })),
    };
  },

  // ---------- Courses ----------
  async listCourses(query: ListCoursesQuery) {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await adminRepository.listCourses({
      status: query.status,
      q: query.q,
      skip,
      take: query.limit,
    });

    return {
      items: items.map((c) => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        thumbnailUrl: c.thumbnailUrl,
        level: c.level,
        language: c.language,
        status: c.status,
        rejectionReason: c.rejectionReason,
        publishedAt: c.publishedAt,
        updatedAt: c.updatedAt,
        category: { id: c.category.id, name: c.category.name, slug: c.category.slug },
        instructor: c.instructor,
        enrollmentCount: c._count.enrollments,
        moduleCount: c._count.modules,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async getCourseForReview(courseId: string) {
    const course = await adminRepository.findCourseForReview(courseId);
    if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      level: course.level,
      language: course.language,
      status: course.status,
      rejectionReason: course.rejectionReason,
      publishedAt: course.publishedAt,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
      category: course.category,
      instructor: course.instructor,
      skills: course.skills.map((cs) => cs.skill),
      modules: course.modules.map((m) => ({
        id: m.id,
        title: m.title,
        position: m.position,
        lessons: m.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type,
          contentUrl: l.contentUrl,
          contentText: l.contentText,
          durationSeconds: l.durationSeconds,
          position: l.position,
          isPreview: l.isPreview,
        })),
      })),
      enrollmentCount: course._count.enrollments,
    };
  },

  async approveCourse(adminId: string, courseId: string) {
    const course = await adminRepository.findCourseById(courseId);
    if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    if (course.status !== 'PENDING_REVIEW') {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        `Only PENDING_REVIEW courses can be approved (current: ${course.status})`,
      );
    }

    const updated = await adminRepository.updateCourseStatus(courseId, 'PUBLISHED', {
      publishedAt: new Date(),
      rejectionReason: null,
    });

    await writeAudit({
      actorId: adminId,
      action: 'COURSE_APPROVED',
      targetType: 'COURSE',
      targetId: courseId,
      metadata: {
        title: course.title,
        instructorId: course.instructor.id,
        instructorName: course.instructor.fullName,
      },
    });

    createNotification({
      userId: course.instructor.id,
      type: 'COURSE_APPROVED',
      title: 'Course approved',
      message: `Your course "${course.title}" has been approved and is now live.`,
      url: '/teacher',
      data: { courseId, courseTitle: course.title },
    });

    return updated;
  },

  async rejectCourse(adminId: string, courseId: string, reason: string) {
    const course = await adminRepository.findCourseById(courseId);
    if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    if (course.status !== 'PENDING_REVIEW') {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        `Only PENDING_REVIEW courses can be rejected (current: ${course.status})`,
      );
    }

    const updated = await adminRepository.updateCourseStatus(courseId, 'REJECTED', {
      rejectionReason: reason,
      publishedAt: null,
    });

    await writeAudit({
      actorId: adminId,
      action: 'COURSE_REJECTED',
      targetType: 'COURSE',
      targetId: courseId,
      metadata: {
        title: course.title,
        reason,
        instructorId: course.instructor.id,
        instructorName: course.instructor.fullName,
      },
    });

    createNotification({
      userId: course.instructor.id,
      type: 'COURSE_REJECTED',
      title: 'Course needs revisions',
      message: `Your course "${course.title}" was not approved. Reason: ${reason}`,
      url: '/teacher',
      data: { courseId, courseTitle: course.title, reason },
    });

    return updated;
  },

  // ---------- Users ----------
  async listUsers(query: ListUsersQuery) {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await adminRepository.listUsers({
      role: query.role,
      status: query.status,
      q: query.q,
      skip,
      take: query.limit,
    });

    return {
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        status: u.status,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
        emailVerifiedAt: u.emailVerifiedAt,
        enrollmentCount: u._count.enrollments,
        courseCount: u._count.coursesInstructed,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async updateUserStatus(
    adminId: string,
    userId: string,
    status: 'ACTIVE' | 'SUSPENDED',
  ) {
    if (adminId === userId) {
      throw new AppError(400, 'CANNOT_MODIFY_SELF', 'You cannot change your own status');
    }

    const user = await adminRepository.findUserById(userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    if (user.role === 'ADMIN' && status === 'SUSPENDED') {
      throw new AppError(403, 'CANNOT_SUSPEND_ADMIN', 'Admin accounts cannot be suspended');
    }
    if (user.status === status) {
      return user;
    }

    await adminRepository.updateUserStatus(userId, status);

    await writeAudit({
      actorId: adminId,
      action: status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
      targetType: 'USER',
      targetId: userId,
      metadata: { email: user.email, fullName: user.fullName, previousStatus: user.status },
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status,
    };
  },

  // ---------- Categories ----------
  async listCategories() {
    const items = await adminRepository.listCategories();
    return items.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      courseCount: c._count.courses,
    }));
  },

  async createCategory(adminId: string, input: CreateCategoryInput) {
    const slug = slugify(input.name);
    if (!slug) throw new AppError(400, 'INVALID_NAME', 'Category name cannot be empty');

    const existing = await adminRepository.findCategoryBySlug(slug);
    if (existing) {
      throw new AppError(409, 'CATEGORY_EXISTS', 'A category with this name already exists');
    }

    const category = await adminRepository.createCategory({
      name: input.name,
      slug,
      description: input.description,
    });

    await writeAudit({
      actorId: adminId,
      action: 'CATEGORY_CREATED',
      targetType: 'CATEGORY',
      targetId: category.id,
      metadata: { name: category.name },
    });

    return category;
  },

  async updateCategory(adminId: string, categoryId: string, input: UpdateCategoryInput) {
    const category = await adminRepository.findCategoryById(categoryId);
    if (!category) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');

    const data: Record<string, unknown> = {};
    if (input.name !== undefined) {
      data.name = input.name;
      const newSlug = slugify(input.name);
      if (newSlug !== category.slug) {
        const conflict = await adminRepository.findCategoryBySlug(newSlug);
        if (conflict) {
          throw new AppError(409, 'CATEGORY_EXISTS', 'Another category already uses this name');
        }
        data.slug = newSlug;
      }
    }
    if (input.description !== undefined) data.description = input.description;

    const updated = await adminRepository.updateCategory(categoryId, data);

    await writeAudit({
      actorId: adminId,
      action: 'CATEGORY_UPDATED',
      targetType: 'CATEGORY',
      targetId: categoryId,
      metadata: { previousName: category.name, newName: updated.name },
    });

    return updated;
  },

  async deleteCategory(adminId: string, categoryId: string) {
    const category = await adminRepository.findCategoryById(categoryId);
    if (!category) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');

    const courseCount = await adminRepository.countCoursesInCategory(categoryId);
    if (courseCount > 0) {
      throw new AppError(
        409,
        'CATEGORY_IN_USE',
        `Cannot delete: ${courseCount} course${courseCount === 1 ? '' : 's'} use this category`,
      );
    }

    await adminRepository.deleteCategory(categoryId);

    await writeAudit({
      actorId: adminId,
      action: 'CATEGORY_DELETED',
      targetType: 'CATEGORY',
      targetId: categoryId,
      metadata: { name: category.name },
    });

    return { deleted: true };
  },

  // ---------- Skills ----------
  async listSkills() {
    const items = await adminRepository.listSkills();
    return items.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      courseCount: s._count.courses,
    }));
  },

  async createSkill(adminId: string, input: CreateSkillInput) {
    const slug = slugify(input.name);
    if (!slug) throw new AppError(400, 'INVALID_NAME', 'Skill name cannot be empty');

    const existing = await adminRepository.findSkillBySlug(slug);
    if (existing) {
      throw new AppError(409, 'SKILL_EXISTS', 'A skill with this name already exists');
    }

    const skill = await adminRepository.createSkill({ name: input.name, slug });

    await writeAudit({
      actorId: adminId,
      action: 'SKILL_CREATED',
      targetType: 'SKILL',
      targetId: skill.id,
      metadata: { name: skill.name },
    });

    return skill;
  },

  async updateSkill(adminId: string, skillId: string, input: UpdateSkillInput) {
    const skill = await adminRepository.findSkillById(skillId);
    if (!skill) throw new AppError(404, 'SKILL_NOT_FOUND', 'Skill not found');

    const data: Record<string, unknown> = {};
    if (input.name !== undefined) {
      data.name = input.name;
      const newSlug = slugify(input.name);
      if (newSlug !== skill.slug) {
        const conflict = await adminRepository.findSkillBySlug(newSlug);
        if (conflict) {
          throw new AppError(409, 'SKILL_EXISTS', 'Another skill already uses this name');
        }
        data.slug = newSlug;
      }
    }

    const updated = await adminRepository.updateSkill(skillId, data);

    await writeAudit({
      actorId: adminId,
      action: 'SKILL_UPDATED',
      targetType: 'SKILL',
      targetId: skillId,
      metadata: { previousName: skill.name, newName: updated.name },
    });

    return updated;
  },

  async deleteSkill(adminId: string, skillId: string) {
    const skill = await adminRepository.findSkillById(skillId);
    if (!skill) throw new AppError(404, 'SKILL_NOT_FOUND', 'Skill not found');

    const usageCount = await adminRepository.countCoursesUsingSkill(skillId);
    if (usageCount > 0) {
      throw new AppError(
        409,
        'SKILL_IN_USE',
        `Cannot delete: ${usageCount} course${usageCount === 1 ? '' : 's'} use this skill`,
      );
    }

    await adminRepository.deleteSkill(skillId);

    await writeAudit({
      actorId: adminId,
      action: 'SKILL_DELETED',
      targetType: 'SKILL',
      targetId: skillId,
      metadata: { name: skill.name },
    });

    return { deleted: true };
  },

  // ---------- Audit ----------
  async listAuditLogs(query: ListAuditLogsQuery) {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await adminRepository.listAuditLogs({
      action: query.action,
      skip,
      take: query.limit,
    });

    return {
      items: items.map((a) => ({
        id: a.id,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        metadata: a.metadata,
        createdAt: a.createdAt,
        actor: a.actor,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },
};