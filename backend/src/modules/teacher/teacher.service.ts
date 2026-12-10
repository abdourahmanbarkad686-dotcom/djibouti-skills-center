import { AppError } from '../../utils/AppError.js';
import { teacherRepository } from './teacher.repository.js';
import type {
  CreateCourseInput,
  UpdateCourseInput,
  CreateModuleInput,
  UpdateModuleInput,
  CreateLessonInput,
  UpdateLessonInput,
} from './teacher.schemas.js';
import type { CourseStatus, LessonType } from '@prisma/client';

const EDITABLE_STATUSES: CourseStatus[] = ['DRAFT', 'REJECTED'];

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

async function generateUniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || 'course';
  let candidate = base;
  let attempt = 1;
  while (await teacherRepository.slugExists(candidate)) {
    attempt += 1;
    candidate = `${base}-${attempt}`;
  }
  return candidate;
}

export const teacherService = {
  // ---------- Course ----------
  async listCourses(instructorId: string) {
    const courses = await teacherRepository.listOwnCourses(instructorId);

    return courses.map((c) => ({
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
      category: {
        id: c.category.id,
        name: c.category.name,
        slug: c.category.slug,
      },
      enrollmentCount: c._count.enrollments,
      moduleCount: c._count.modules,
    }));
  },

  async getCourse(courseId: string, instructorId: string) {
    const course = await teacherRepository.findOwnCourse(courseId, instructorId);
    if (!course) {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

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
      category: {
        id: course.category.id,
        name: course.category.name,
        slug: course.category.slug,
      },
      instructor: { id: course.instructorId },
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
      skills: course.skills.map((cs) => cs.skill),
      enrollmentCount: course._count.enrollments,
    };
  },

  async createCourse(instructorId: string, input: CreateCourseInput) {
    const category = await teacherRepository.categoryExists(input.categoryId);
    if (!category) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Category not found');
    }

    const slug = await generateUniqueSlug(input.title);

    return teacherRepository.createCourse({
      slug,
      title: input.title,
      description: input.description,
      thumbnailUrl: input.thumbnailUrl,
      categoryId: input.categoryId,
      instructorId,
      level: input.level,
      language: input.language,
      status: 'DRAFT',
    });
  },

  async updateCourse(courseId: string, instructorId: string, input: UpdateCourseInput) {
    const course = await teacherRepository.findOwnCourse(courseId, instructorId);
    if (!course) {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }
    if (!EDITABLE_STATUSES.includes(course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot edit a course that is ${course.status}`,
      );
    }
    if (input.categoryId) {
      const category = await teacherRepository.categoryExists(input.categoryId);
      if (!category) {
        throw new AppError(400, 'INVALID_CATEGORY', 'Category not found');
      }
    }

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.thumbnailUrl !== undefined) data.thumbnailUrl = input.thumbnailUrl;
    if (input.categoryId !== undefined) data.category = { connect: { id: input.categoryId } };
    if (input.level !== undefined) data.level = input.level;
    if (input.language !== undefined) data.language = input.language;

    return teacherRepository.updateCourse(courseId, data);
  },

  async deleteCourse(courseId: string, instructorId: string) {
    const course = await teacherRepository.findOwnCourse(courseId, instructorId);
    if (!course) {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }
    if (course.status !== 'DRAFT') {
      throw new AppError(
        403,
        'COURSE_NOT_DELETABLE',
        `Cannot delete a course that is ${course.status}`,
      );
    }

    await teacherRepository.deleteCourse(courseId);
    return { deleted: true };
  },

  async submitCourse(courseId: string, instructorId: string) {
    const course = await teacherRepository.findOwnCourse(courseId, instructorId);
    if (!course) {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }
    if (!EDITABLE_STATUSES.includes(course.status)) {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        `Cannot submit a course that is ${course.status}`,
      );
    }

    const totalLessons = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
    if (totalLessons === 0) {
      throw new AppError(
        400,
        'COURSE_EMPTY',
        'Add at least one module with one lesson before submitting',
      );
    }

    return teacherRepository.updateCourse(courseId, {
      status: 'PENDING_REVIEW',
      rejectionReason: null,
    });
  },

  // ---------- Module ----------
  async createModule(courseId: string, instructorId: string, input: CreateModuleInput) {
    const course = await teacherRepository.findOwnCourse(courseId, instructorId);
    if (!course) {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }
    if (!EDITABLE_STATUSES.includes(course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${course.status}`,
      );
    }

    const position = course.modules.length;
    return teacherRepository.createModule({
      courseId,
      title: input.title,
      position,
    });
  },

  async updateModule(moduleId: string, instructorId: string, input: UpdateModuleInput) {
    const mod = await teacherRepository.findOwnModule(moduleId, instructorId);
    if (!mod) {
      throw new AppError(404, 'MODULE_NOT_FOUND', 'Module not found');
    }
    if (!EDITABLE_STATUSES.includes(mod.course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${mod.course.status}`,
      );
    }

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;

    return teacherRepository.updateModule(moduleId, data);
  },

  async deleteModule(moduleId: string, instructorId: string) {
    const mod = await teacherRepository.findOwnModule(moduleId, instructorId);
    if (!mod) {
      throw new AppError(404, 'MODULE_NOT_FOUND', 'Module not found');
    }
    if (!EDITABLE_STATUSES.includes(mod.course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${mod.course.status}`,
      );
    }

    await teacherRepository.deleteModule(moduleId);
    return { deleted: true };
  },

  async reorderModules(
    courseId: string,
    instructorId: string,
    moduleIds: string[],
  ) {
    const course = await teacherRepository.findOwnCourse(courseId, instructorId);
    if (!course) {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }
    if (!EDITABLE_STATUSES.includes(course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${course.status}`,
      );
    }

    const existingIds = new Set(course.modules.map((m) => m.id));
    if (existingIds.size !== moduleIds.length) {
      throw new AppError(
        400,
        'INVALID_REORDER',
        'moduleIds must include every module in the course exactly once',
      );
    }
    for (const id of moduleIds) {
      if (!existingIds.has(id)) {
        throw new AppError(400, 'INVALID_REORDER', `Module ${id} does not belong to this course`);
      }
    }

    const updates = moduleIds.map((id, index) => ({ id, position: index }));
    await teacherRepository.setModulePositions(updates);

    return { reordered: true };
  },

  // ---------- Lesson ----------
  async createLesson(
    moduleId: string,
    instructorId: string,
    input: CreateLessonInput,
  ) {
    const mod = await teacherRepository.findOwnModule(moduleId, instructorId);
    if (!mod) {
      throw new AppError(404, 'MODULE_NOT_FOUND', 'Module not found');
    }
    if (!EDITABLE_STATUSES.includes(mod.course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${mod.course.status}`,
      );
    }

    const position = mod.lessons.length;

    return teacherRepository.createLesson({
      moduleId,
      title: input.title,
      type: input.type as LessonType,
      contentUrl: input.contentUrl ?? null,
      contentText: input.contentText ?? null,
      durationSeconds: input.durationSeconds ?? null,
      isPreview: input.isPreview,
      position,
    });
  },

  async updateLesson(lessonId: string, instructorId: string, input: UpdateLessonInput) {
    const lesson = await teacherRepository.findOwnLesson(lessonId, instructorId);
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found');
    }
    if (!EDITABLE_STATUSES.includes(lesson.module.course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${lesson.module.course.status}`,
      );
    }

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.contentUrl !== undefined) data.contentUrl = input.contentUrl;
    if (input.contentText !== undefined) data.contentText = input.contentText;
    if (input.durationSeconds !== undefined) data.durationSeconds = input.durationSeconds;
    if (input.isPreview !== undefined) data.isPreview = input.isPreview;

    return teacherRepository.updateLesson(lessonId, data);
  },

  async deleteLesson(lessonId: string, instructorId: string) {
    const lesson = await teacherRepository.findOwnLesson(lessonId, instructorId);
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found');
    }
    if (!EDITABLE_STATUSES.includes(lesson.module.course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${lesson.module.course.status}`,
      );
    }

    await teacherRepository.deleteLesson(lessonId);
    return { deleted: true };
  },

  async reorderLessons(
    moduleId: string,
    instructorId: string,
    lessonIds: string[],
  ) {
    const mod = await teacherRepository.findOwnModule(moduleId, instructorId);
    if (!mod) {
      throw new AppError(404, 'MODULE_NOT_FOUND', 'Module not found');
    }
    if (!EDITABLE_STATUSES.includes(mod.course.status)) {
      throw new AppError(
        403,
        'COURSE_NOT_EDITABLE',
        `Cannot modify a course that is ${mod.course.status}`,
      );
    }

    const existingIds = new Set(mod.lessons.map((l) => l.id));
    if (existingIds.size !== lessonIds.length) {
      throw new AppError(
        400,
        'INVALID_REORDER',
        'lessonIds must include every lesson in the module exactly once',
      );
    }
    for (const id of lessonIds) {
      if (!existingIds.has(id)) {
        throw new AppError(
          400,
          'INVALID_REORDER',
          `Lesson ${id} does not belong to this module`,
        );
      }
    }

    const updates = lessonIds.map((id, index) => ({ id, position: index }));
    await teacherRepository.setLessonPositions(updates);

    return { reordered: true };
  },
};