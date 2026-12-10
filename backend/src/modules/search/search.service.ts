import { searchRepository } from './search.repository.js';

const MIN_QUERY = 2;
const MAX_PER_TYPE = 5;

export const searchService = {
  async search(rawQuery: string) {
    const q = rawQuery.trim();
    if (q.length < MIN_QUERY) {
      return {
        query: q,
        courses: [],
        jobs: [],
        skills: [],
        total: 0,
      };
    }

    const [courses, jobs, skills] = await Promise.all([
      searchRepository.courses(q, MAX_PER_TYPE),
      searchRepository.jobs(q, MAX_PER_TYPE),
      searchRepository.skills(q, MAX_PER_TYPE),
    ]);

    const coursesOut = courses.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      level: c.level,
      thumbnailUrl: c.thumbnailUrl,
      category: c.category.name,
      instructor: c.instructor.fullName,
      enrollmentCount: c._count.enrollments,
    }));

    const jobsOut = jobs.map((j) => ({
      id: j.id,
      title: j.title,
      type: j.type,
      level: j.level,
      location: j.location,
      isRemote: j.isRemote,
      company: j.company.name,
    }));

    const skillsOut = skills.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      courseCount: s._count.courses,
    }));

    return {
      query: q,
      courses: coursesOut,
      jobs: jobsOut,
      skills: skillsOut,
      total: coursesOut.length + jobsOut.length + skillsOut.length,
    };
  },
};